# DevyOpsy — Project Documentation

> **Document purpose:** A single architectural and operational overview of DevyOpsy, covering the product, backend services, build and deployment workflows, infrastructure responsibilities, and the boundaries of the current implementation.
>
> **Accuracy note:** This document is based on the project design documents and service contracts supplied with the project, the Frontend API Endpoints document, and the Deployment Service v1 README. The Terraform repository, GitOps repository contents, frontend source, Auth Service source, and Build Service source were not available for direct inspection while preparing this document. Therefore, infrastructure-specific implementation details and some service internals are explicitly marked as **not verified from source** rather than inferred.

---

## 1. Project Overview

DevyOpsy is an internal Platform as a Service (PaaS) intended to make application deployment accessible to developers who do not have deep DevOps or Kubernetes experience.

A developer interacts with the platform through a web interface, registers an application repository, and supplies a limited set of runtime and build configuration. The platform is designed to take responsibility for the stages that normally require a developer to understand containerization, image publishing, deployment configuration, and Kubernetes.

The intended product journey is:

```text
Developer
   |
   v
DevyOpsy Frontend
   |
   v
Application Configuration
   |
   v
Build Workflow
   |
   v
Container Image + Registry
   |
   v
Deployment Configuration
   |
   v
GitOps Repository
   |
   v
Argo CD
   |
   v
Kubernetes Workload
   |
   v
Application URL
```

This is the platform's intended end-to-end model. The current Deployment Service v1 implementation has an important integration boundary: it accepts an already-built artifact, writes Kubernetes manifests to Gitea, and stops after the Git push. The supplied Deployment Service documentation explicitly states that the Application Service and Build Service are not integrated with it in v1, and artifacts are registered manually. Therefore, the diagram above represents the overall product model, not proof that every transition is automated in the current implementation.

### 1.1 Main architectural areas

DevyOpsy can be understood as two connected areas:

- **Application platform:** the frontend and backend services through which developers register applications, authenticate, request builds, inspect build information, and initiate deployments.
- **DevOps and runtime platform:** the infrastructure, container build environment, image registry, GitOps repository, Argo CD, Kubernetes, and networking components that support the platform and run deployed applications.

### 1.2 Architectural goals

The original system design identifies the following goals:

- **Low ceremony:** developers should not need to understand the details of Docker, CI/CD, or Kubernetes to deploy an application.
- **Clear ownership:** each service owns a distinct domain and its data.
- **Independent evolution:** services should be independently buildable, deployable, and scalable.
- **Asynchronous long-running work:** build and deployment operations should not hold API requests open for their full duration.
- **Security at service boundaries:** authentication is centralized, while authorization is enforced by the service that owns each resource.
- **Extensibility:** build engines, registries, application runtimes, and deployment targets should be replaceable or extendable.
- **Operational visibility:** application and build state should be represented explicitly rather than hidden inside long-running requests.

These are the architecture's design goals. The implementation status of each capability must be judged from the relevant service, not from the goal alone.

---

## 2. System Architecture

The application design separates the platform into four backend domains, with a frontend as the developer-facing interface.

| Component | Primary responsibility | Data or domain ownership |
|---|---|---|
| Frontend | Developer interface and user workflows | UI state and client-side session handling |
| Auth Service | Registration, login, user identity, and token issuance | Users and credentials |
| Application Service | Application metadata, configuration, ownership, and build initiation | Applications and build references |
| Build Service | Source checkout, image build, registry publishing, and build execution history | Detailed build records and image metadata |
| Deployment Service | Artifact registration, deployment configuration generation, and GitOps commits | Artifacts, deployments, and deployment revisions |

The four backend services follow a domain-oriented separation. The frontend calls the Auth, Application, and Deployment APIs. The Build Service is documented as an internal service with no direct frontend endpoints.

### 2.1 High-level component diagram

```mermaid
flowchart TB
    DEV[Developer] --> FE[DevyOpsy Frontend]

    FE --> AUTH[Auth Service]
    FE --> APP[Application Service]
    FE --> DEPLOY[Deployment Service]

    APP -. "Build request contract" .-> BROKER[(Redis / Celery broker)]
    BROKER -. "build queue" .-> BUILD[Build Service]

    BUILD -. "Build result callback / result contract" .-> APP
    BUILD -. "Successful image artifact handoff is described in design" .-> DEPLOY

    DEPLOY --> GIT[Gitea GitOps Repository]
    GIT --> ARGO[Argo CD]
    ARGO --> K8S[Kubernetes]
    K8S --> ROUTE[Gateway / HTTPRoute / Service]
    ROUTE --> USERAPP[Deployed Application]
```

**Diagram interpretation:** the Application-to-Build relationship is specified in the Application and Build service design documents. The Build-to-Deployment handoff is described in the Build design, but the Deployment Service v1 README says the two services are not integrated in the current v1. The dotted connection must therefore be treated as a designed contract, not a verified automated integration.

---

## 3. Frontend

The frontend is the main interface through which developers interact with DevyOpsy.

The supplied `FRONTEND_ENDPOINTS.md` defines three backend base URLs in the local Compose environment:

| Service | Local base URL |
|---|---|
| Auth / Users | `http://localhost:8001` |
| Application | `http://localhost:3000` |
| Deployment | `http://localhost:8003` |

The Build Service has no frontend endpoints and is documented as an internal service.

### 3.1 Frontend responsibilities

Based on the supplied endpoint contract, the frontend supports these functional areas:

- User registration, login, logout, and profile management.
- Application creation, listing, retrieval, editing, and deletion.
- Application environment-variable management.
- Build initiation and build-history retrieval.
- Artifact selection and deployment operations.
- Deployment listing, deployment details, and revision history.

The frontend sends the access token as a Bearer token to protected endpoints.

### 3.2 Build status versus deployment status

The frontend endpoint notes make an important distinction: the dashboard displays **build status**, not deployment status.

The Application Service build states exposed in the endpoint contract are:

- `NOT_BUILT`
- `QUEUED`
- `BUILDING`
- `READY`
- `FAILED`

The Deployment API has a separate status vocabulary:

- `PENDING`
- `SYNCING`
- `HEALTHY`
- `FAILED`

These statuses describe different stages. A successful build does not prove that a deployment has been synchronized or that an application is healthy.

### 3.3 Session renewal issue

The supplied frontend endpoint document records a known authentication issue:

- `POST /login/` returns an access token but an empty refresh token (`"refresh": ""`).
- The documented explanation is that the current `dj-rest-auth` JWT cookie configuration hides the refresh token on login when `JWT_AUTH_HTTPONLY` remains enabled and no refresh cookie is configured.
- As a result, the frontend cannot renew a login session through `/token/refresh/` using the login response.
- The endpoint document notes that registration does return a refresh token, so the refresh endpoint can use the token returned by registration.

This is a documented issue in the supplied API contract and should be rechecked against the current Auth Service implementation before being treated as fixed or still present.

---

## 4. Authentication Service

The Auth Service owns user identity and authentication.

The architecture documents describe it as responsible for:

- User registration.
- Login and credential verification.
- User identity and profile information.
- Issuing signed JWT access tokens.

The Application Service design specifies RS256 token signing by the Auth Service using a private key held by the Auth Service. Other services receive or mount the corresponding public key and verify tokens locally.

### 4.1 Authentication and authorization boundaries

Authentication answers: **Who is making this request?**

Authorization answers: **Is this user allowed to access this resource?**

The Auth Service is the source of truth for user identity. Application and Deployment services enforce access to their own resources using the identity represented in the JWT.

### 4.2 Local JWT verification

The documented design uses asymmetric JWT signing:

1. Auth Service signs a token with its private key.
2. A client sends the token to another service.
3. The receiving service verifies the signature using the public key.
4. The service reads the user identifier claim.
5. The service applies its own resource ownership rules.

This avoids a network call to Auth Service for every authenticated API request. It also avoids giving other services access to the signing private key.

The Deployment Service v1 README confirms this behavior in its implementation: it verifies RS256 JWTs using a configured public key, requires the `exp` claim, extracts the configured user ID claim (default `user_id`), and does not call Auth Service.

The supplied Application Service design describes the same local verification approach.

### 4.3 Service data boundaries

Other services do not own user records. They store the user identifier as a plain value such as `owner_id`, rather than defining a database foreign key to the Auth Service's user table.

This keeps service databases independent and prevents one service from depending directly on another service's database schema.

**Verification limitation:** the Auth Service source code and its database models were not available for direct inspection for this document. Its detailed implementation and current token configuration are therefore not independently verified here.

---

## 5. Application Service

The Application Service owns application metadata and the user's relationship to their applications.

The supplied service design describes it as the entry point for registering an application and initiating a build. It does not own Docker image building, Jenkins execution, registry publishing, or Kubernetes resources.

### 5.1 Responsibilities

The documented responsibilities include:

- Creating and maintaining application records.
- Storing repository and branch information.
- Storing the selected application type.
- Storing build-related configuration such as source directory, requirements file, port, and run command.
- Managing application ownership.
- Managing environment variables.
- Initiating builds through a defined Build Service contract.
- Maintaining high-level build references and exposing build status to the frontend.

The supplied frontend API contract lists supported application types as:

- `django`
- `flask`
- `node`
- `react`

### 5.2 Application ownership

The Application Service owns application records. Each application is associated with an `owner_id` derived from the authenticated user's JWT identity.

The design explicitly avoids a cross-service foreign key to the Auth Service's user table.

### 5.3 Build initiation contract

The Application Service design specifies an asynchronous handoff to the Build Service through Celery using Redis as the broker.

The proposed task contract is:

- Queue: `build`
- Task name: `builds.start_build`
- Transport: Celery message through Redis
- Payload: a snapshot of the application configuration and identifiers

The snapshot includes values such as:

- `request_id`
- `application_id`
- `owner_id`
- application name
- repository URL
- branch
- application type
- source directory
- requirements file
- port
- run command

The snapshot approach means the Build Service receives the configuration as it existed when the build was requested. It does not need to query the Application Service database to reconstruct the request.

The design also specifies that the Application Service should create its build reference inside a database transaction and publish the Celery message only after the transaction commits. This avoids publishing a build request for a database record that later rolls back.

### 5.4 Build result contract

The Application Service design describes a result callback from the Build Service to an internal Application Service endpoint:

`POST /internal/builds/{request_id}/result/`

The callback payload is expected to carry build identity, status, image repository, tag, digest, commit SHA, error information, and timestamps.

The callback is documented as using an internal service token rather than a user JWT.

The frontend endpoint contract exposes build history through:

- `POST /applications/{id}/build/`
- `GET /applications/{id}/builds/`

The build request endpoint is documented as returning `202 Accepted` with a request ID and `QUEUED` status.

### 5.5 Important distinction

The above describes the Application Service design and its published frontend contract. The repository source was not available for direct verification during preparation of this document. The actual runtime wiring, Celery configuration, callback implementation, and exact database schema should be confirmed against the current Application Service repository.

---

## 6. Build Service

The Build Service is responsible for transforming application source code into a container image.

The supplied Build Service design describes it as owning the build lifecycle and the details of the source-to-image process. It receives application configuration as a snapshot and should not treat itself as the source of truth for application metadata.

### 6.1 Responsibilities in the design

The Build Service design assigns it responsibility for:

- Accepting and validating build requests.
- Creating and tracking build records.
- Resolving the source repository and commit.
- Selecting a build template based on application type.
- Rendering a Dockerfile.
- Executing the image build.
- Pushing the image to a container registry.
- Recording image repository, tag, digest, and commit SHA.
- Recording build success or failure.
- Making a successful image artifact available to the deployment stage.

It does not own user identity, application CRUD, Kubernetes resources, runtime management, or public gateway routing.

### 6.2 Build lifecycle

The supplied Build Service design proposes the following state progression:

```mermaid
stateDiagram-v2
    [*] --> QUEUED
    QUEUED --> PREPARING
    PREPARING --> BUILDING
    BUILDING --> PUSHING
    PUSHING --> SUCCESS
    QUEUED --> FAILED
    PREPARING --> FAILED
    BUILDING --> FAILED
    PUSHING --> FAILED
    SUCCESS --> [*]
    FAILED --> [*]
```

The states represent:

- `QUEUED`: the request has been accepted and recorded.
- `PREPARING`: source checkout and build preparation are underway.
- `BUILDING`: the image is being built.
- `PUSHING`: the image is being published to the registry.
- `SUCCESS`: the image is available and its metadata has been recorded.
- `FAILED`: the build could not complete.

This state machine comes from the supplied design document. It is not independently verified against the Build Service source.

### 6.3 Build templates and Dockerfile generation

The Build Service design describes a template-based approach:

1. Read the `application_type` from the build request.
2. Select the matching Dockerfile template.
3. Load the selected template version.
4. Validate the template variables.
5. Render the Dockerfile using Jinja2.
6. Write the generated Dockerfile into the build workspace.
7. Execute the configured build engine.

The design names Django, Flask, Node.js, and React as supported application types.

### 6.4 Build execution strategy

The Build Service design discusses several possible execution strategies:

- Jenkins-based builds.
- GitHub Actions-based builds.
- Kubernetes-native builds using tools such as BuildKit or Kaniko.

It gives Jenkins as a recommendation for an initial implementation, but explicitly leaves the final build-engine decision open. The document also leaves the broker choice, registry choice, log storage, private repository authentication, and some concurrency decisions open.

Therefore, this documentation does **not** claim that Jenkins, GitHub Actions, BuildKit, or Kaniko is the final implemented build engine. The Build Service repository and its workflows must be inspected to establish that.

### 6.5 Image identity

The Build Service design expects successful builds to record:

- Image repository.
- Image tag.
- Image digest.
- Exact source commit SHA.

The image digest is important because tags can be moved or reused. A digest identifies the image content itself and allows the deployment stage to refer to the exact image produced by a build.

The Deployment Service v1 README confirms that it stores repository, tag, digest, and commit metadata and renders the deployed image as `image_repository@image_digest`.

### 6.6 Build-to-deployment handoff

The Build Service design describes notifying the Deployment Service after a successful build. It discusses HTTP callback and Celery messaging as alternatives, with Celery slightly favored for consistency but no final decision recorded in that design document.

However, the Deployment Service v1 README explicitly states that Application Service and Build Service are not integrated with Deployment Service in v1. Artifacts are manually registered through the Deployment Service API.

That implementation boundary takes precedence over the earlier intended end-to-end design.

---

## 7. Deployment Service

The Deployment Service is the best-documented implementation component in the supplied materials. Its README is explicitly titled **Deployment Service (v1)** and states that it describes the code as implemented.

It is a Django and Django REST Framework service that accepts an already-built container image artifact, renders Kubernetes manifests with Jinja2, and commits those manifests to a GitOps repository hosted on Gitea.

Its responsibility ends after the Git push. It does not directly apply Kubernetes resources and does not call the Argo CD API.

### 7.1 What the service owns

| Owns | Does not own |
|---|---|
| Artifact records | User identity or token issuance |
| Deployment records | Application records |
| Deployment revision history | Building container images |
| Rendering Kubernetes manifests | Applying resources to Kubernetes |
| Writing and pushing GitOps changes | Argo CD synchronization and workload health |
| Local JWT verification | Runtime health monitoring |

The service stores `application_id` and `owner_id` as plain integer identifiers. It does not define cross-service foreign keys to Application or Auth databases.

### 7.2 Internal structure

The supplied README documents this project structure:

```text
deployment-service/
├── manage.py
├── deploy/
│   ├── settings.py
│   ├── urls.py
│   ├── asgi.py
│   └── wsgi.py
├── app/
│   ├── models.py
│   ├── serializers.py
│   ├── views.py
│   ├── urls.py
│   ├── authentication.py
│   ├── permissions.py
│   ├── services.py
│   ├── gitea.py
│   ├── admin.py
│   ├── tests.py
│   └── migrations/
└── templates/
    └── kubernetes/
        ├── namespace.yaml.j2
        ├── deployment.yaml.j2
        ├── service.yaml.j2
        ├── httproute.yaml.j2
        └── kustomization.yaml.j2
```

The documented dependency direction is:

```text
Views → Services → Models / Gitea integration
Views → Serializers → Models
```

The deployment orchestration is separated from the DRF API layer. The Gitea integration is implemented through Git CLI operations.

### 7.3 Data model

The service owns three main models:

| Model | Purpose |
|---|---|
| `Artifact` | Represents an already-built container image and its metadata |
| `Deployment` | Represents the current deployment for an application in an environment |
| `DeploymentRevision` | Records each deployment attempt and the artifact used |

An `Artifact` stores a unique `build_id`, application and owner identifiers, image repository, tag, digest, commit SHA, application type, port, and creation time.

A `Deployment` stores the application and owner identifiers, environment (`dev` or `prod`), selected artifact, generated namespace, resource name, hostname, status, and error message. The database enforces one deployment per `application_id` and `environment`.

A `DeploymentRevision` records the artifact, commit, image digest, status, error message, and creation time for an individual deployment attempt.

### 7.4 Authentication and authorization

Every API endpoint requires a Bearer JWT.

The service verifies RS256 signatures using the Auth Service's public key. The public key is loaded from `JWT_PUBLIC_KEY_PATH`. The token must contain an `exp` claim and the configured user ID claim, which defaults to `user_id`.

The service does not issue tokens and does not call Auth Service.

The owner identifier is derived from the verified JWT. A client-supplied `owner_id` is ignored when creating an artifact. Deployment operations verify that the caller owns the artifact and that its `application_id` matches the requested application.

### 7.5 Artifact registration

The main artifact creation endpoint is:

`POST /api/artifacts/`

The documented request includes:

- `build_id`
- `application_id`
- `image_repository`
- `image_tag`
- `image_digest`
- `commit_sha`
- `application_type`
- `port`

The service derives `owner_id` from the authenticated JWT.

A duplicate `build_id` is rejected, ensuring that one build identifier cannot be registered as multiple artifacts.

This endpoint is the manual bridge between the build and deployment sides in v1.

### 7.6 Deployment creation

The main deployment endpoint is:

`POST /api/deployments/`

The request selects:

- `application_id`
- `environment`
- `artifact_id`

The service validates that the artifact exists, belongs to the authenticated owner, and matches the requested application.

The deployment service then:

1. Derives deterministic names for the namespace, Kubernetes resource, and host.
2. Creates or retrieves the deployment record for the application and environment.
3. Creates a deployment revision.
4. Builds the template context.
5. Renders the Kubernetes manifests.
6. Writes the manifests into the configured GitOps directory.
7. Commits and pushes the changes to Gitea.
8. Marks the deployment and revision as `SYNCING` after the Git operation succeeds.

### 7.7 Generated Kubernetes resources

The supplied README documents five generated files:

- Namespace.
- Deployment.
- Service.
- HTTPRoute.
- Kustomization.

The Deployment manifest uses an immutable image reference:

```text
image_repository@image_digest
```

The generated HTTPRoute attaches to an existing Gateway using configured `GATEWAY_NAME` and `GATEWAY_NAMESPACE` values. The Deployment Service does not create the shared Gateway itself.

The documented default naming example uses an application-specific namespace and host, such as:

```text
Namespace: app-42-dev
Resource:  app-42
Host:      app-42-dev.devyopsy.local
```

The GitOps path is organized by owner, application, and environment:

```text
apps/<owner_id>/<application_id>/<environment>/
```

### 7.8 Gitea integration

The Deployment Service uses the Git CLI to update the GitOps repository.

The README documents configuration for:

- Gitea base URL.
- Access token.
- Repository owner and repository name.
- GitOps branch.
- Git author name and email.
- Git command timeout.

The service clones or updates the configured repository, writes the rendered files, commits the changes, and pushes them to the configured branch.

Gitea stores the desired deployment configuration. It does not itself apply Kubernetes resources.

### 7.9 Deployment status semantics

The service defines these statuses:

| Status | Meaning in the Deployment Service |
|---|---|
| `PENDING` | Deployment attempt has been created and has not completed its Git operation |
| `SYNCING` | The GitOps changes were successfully committed and pushed |
| `FAILED` | The service encountered a handled failure during manifest generation or Git operations |
| `HEALTHY` | Defined in the status choices, but not set by the current implementation |

**Critical distinction:** `SYNCING` means that the GitOps repository was updated successfully. It does not mean that Argo CD has synchronized the application, that Kubernetes has created healthy Pods, or that the public application URL is responding.

The Deployment Service does not observe Argo CD or Kubernetes after the push.

### 7.10 Other deployment API operations

The supplied frontend API contract documents:

- `GET /deployments/`
- `GET /deployments/{id}/`
- `GET /deployments/{id}/revisions/`
- `POST /deployments/`
- `POST /deployments/{id}/redeploy/`
- `GET /artifacts/`
- `GET /artifacts/{id}/`

The redeploy operation reapplies the current artifact using the latest environment variables, according to the frontend endpoint contract.

The Deployment Service README documents plain-array list responses without pagination.

### 7.11 Current v1 limitations

The Deployment Service README explicitly lists these limitations:

- No Celery, Redis, or background worker; deployment processing runs synchronously in the API request.
- No Application Service or Build Service integration.
- No Argo CD API integration.
- No generation of Argo CD `Application` objects.
- No Kubernetes API access.
- No deployment health synchronization; `HEALTHY` is never set.
- No automatic deployment when an artifact is created.
- No rollback API; only revision history is stored.
- No canary, blue-green, autoscaling, probes, resource limits, or secrets support.
- No undeploy or delete operation that removes files from the GitOps repository.
- No verification that an image or digest actually exists in the registry.
- No pagination on list endpoints.

These limitations define the actual boundary of the documented v1 service.

---

## 8. End-to-End Workflows

This section separates the intended product workflow from the documented v1 behavior.

### 8.1 Intended product workflow

The architecture documents describe this high-level flow:

1. A developer authenticates through the Auth Service.
2. The developer registers an application through the frontend.
3. The Application Service stores the application metadata and ownership.
4. The developer requests a build.
5. The Application Service publishes a build request to the Celery broker.
6. The Build Service consumes the request and builds a container image.
7. The Build Service pushes the image to a registry and records its metadata.
8. A successful image is handed to the deployment stage.
9. The Deployment Service generates Kubernetes manifests and updates the GitOps repository.
10. Argo CD detects the Git change and applies the manifests to Kubernetes.
11. The Kubernetes networking layer routes traffic to the deployed application.

This is the target workflow described across the architecture and service design documents. It should not be interpreted as proof that all service-to-service integrations are currently connected.

### 8.2 Documented v1 workflow

The supplied Deployment Service README documents the following concrete path:

```mermaid
sequenceDiagram
    participant U as Developer
    participant FE as Frontend
    participant APP as Application Service
    participant BUILD as Build Service
    participant DEP as Deployment Service
    participant GIT as Gitea
    participant ARGO as Argo CD
    participant K8S as Kubernetes

    U->>FE: Register / manage application
    FE->>APP: Application API requests
    U->>FE: Request build
    FE->>APP: POST /applications/{id}/build/

    Note over APP,BUILD: Build integration is specified in design docs,<br/>but current runtime integration is not verified here.

    BUILD-->>APP: Build result contract (designed callback)

    Note over BUILD,DEP: v1 README says no automatic integration.<br/>Artifact registration is manual.

    U->>FE: Select an existing artifact
    FE->>DEP: POST /api/artifacts/
    DEP->>DEP: Validate JWT and store artifact
    U->>FE: Request deployment
    FE->>DEP: POST /api/deployments/
    DEP->>DEP: Render Kubernetes manifests
    DEP->>GIT: Commit and push manifests
    DEP-->>FE: 202 Accepted / SYNCING
    GIT-->>ARGO: Git change becomes visible
    ARGO->>K8S: Reconcile manifests
```

The sequence after the Git push is external to the Deployment Service. The README describes Argo CD as separately configured to watch the GitOps repository.

### 8.3 Build status and deployment status are separate

A build can be successful while no deployment exists. A deployment can be marked `SYNCING` while Argo CD is still processing the Git change. Neither state proves that the deployed application is healthy.

The frontend's dashboard is documented as showing build status, not deployment status. The Deployment API separately exposes deployment status and revision history.

---

## 9. DevOps and Infrastructure Architecture

DevyOpsy depends on infrastructure that supports the control plane and hosts user workloads.

The original architecture distinguishes:

- **Control plane:** platform services and their supporting components, such as service databases, message brokers, and build infrastructure.
- **Runtime plane:** the workloads deployed by platform users.

The purpose of this separation is to reduce the blast radius between platform operations and user workloads. A control-plane outage should affect the ability to make changes, but should not inherently require already-running user applications to stop serving traffic.

### 9.1 Infrastructure as Code

The project includes a dedicated Terraform repository:

https://github.com/7ussen2del/DevyOpsy-Infra

Terraform is intended to define and provision the infrastructure on which DevyOpsy operates.

**Not verified from source:** the Terraform files and modules were not available for direct inspection while this document was prepared. Consequently, this document does not assert the exact cloud resources, VPC topology, subnet layout, cluster configuration, node groups, IAM roles, storage configuration, or Terraform module boundaries.

Those details should be added only after reviewing the actual Terraform root module, child modules, variables, outputs, and provider configuration.

### 9.2 Kubernetes runtime

Kubernetes is the target runtime for deployed applications.

The Deployment Service generates Kubernetes configuration for each selected artifact. Its v1 templates include:

- Namespace.
- Deployment.
- Service.
- HTTPRoute.
- Kustomization.

The Deployment Service attaches each generated HTTPRoute to an existing Gateway. The Gateway is an external platform dependency from the Deployment Service's point of view.

**Not verified from source:** the full Kubernetes cluster topology, cluster provisioning, node configuration, storage classes, network policies, ingress or Gateway controller installation, and platform workload manifests require inspection of the infrastructure and GitOps repositories.

### 9.3 GitOps repository

The project has a dedicated GitOps repository:

https://github.com/7ussen2del/GitOps-Deploy

The Deployment Service v1 README documents Gitea as the Git repository host and describes writing application manifests under:

```text
apps/<owner_id>/<application_id>/<environment>/
```

The README also states that Argo CD is configured separately to watch the relevant repository path and apply changes.

The exact Argo CD `Application` definitions, project configuration, repository credentials, watched paths, sync policies, and self-healing/pruning settings were not available for direct inspection. They should not be inferred from the Deployment Service alone.

### 9.4 GitOps deployment flow

```mermaid
flowchart LR
    DS[Deployment Service] -->|Render manifests| MAN[Namespace / Deployment / Service / HTTPRoute / Kustomization]
    MAN -->|Git commit and push| GITEA[Gitea GitOps Repository]
    GITEA -->|Repository change| ARGO[Argo CD]
    ARGO -->|Reconcile desired state| K8S[Kubernetes API]
    K8S --> PODS[Application Workloads]
    PODS --> SVC[Kubernetes Service]
    SVC --> ROUTE[Existing Gateway / HTTPRoute]
    ROUTE --> USER[Application Hostname]
```

The first two transitions are part of the documented Deployment Service v1 behavior. The Argo CD and Kubernetes transitions are described as external reconciliation configured separately. The Deployment Service does not monitor their outcome.

### 9.5 CI/CD and automation

The architecture and Build Service design documents discuss asynchronous build execution, a build worker, Jenkins, container image publishing, and possible alternative build engines. They also describe CI/CD and automation as important parts of the platform.

However, the Build Service design explicitly leaves the final build engine and several operational choices open. The source repositories and CI workflow files were not available for inspection during preparation.

Therefore, this document does not claim a specific final Jenkins pipeline, GitHub Actions workflow, build executor, registry, or Terraform automation pipeline as verified implementation.

---

## 10. Important Design Decisions

### 10.1 Separate services by domain ownership

The platform separates identity, application metadata, image building, and deployment configuration into different services.

This makes each service responsible for one part of the application lifecycle and avoids one service becoming the owner of unrelated data and behavior.

### 10.2 Independent service databases

The architecture documents specify that services should not directly read or write each other's database tables.

Cross-service relationships use identifiers such as `owner_id`, `application_id`, `request_id`, and `build_id`, rather than cross-database foreign keys.

The Deployment Service README confirms this boundary for its own models.

### 10.3 Local JWT verification

The Auth Service issues signed JWTs, while other services verify them locally using the public key.

This avoids a call to Auth Service on every API request and keeps token-signing authority centralized.

### 10.4 Application configuration snapshots

The Application and Build service design documents specify sending a full configuration snapshot to the Build Service.

This prevents the Build Service from depending on the Application Service database and ensures a build uses the configuration that existed when the request was made.

### 10.5 Asynchronous build execution

The Application and Build design documents use Celery and a Redis-compatible broker to decouple build execution from the API request lifecycle.

The intent is to return an accepted build request quickly while workers perform longer-running operations independently.

The current runtime implementation of this contract was not verified from source during this documentation pass.

### 10.6 Immutable image references

The Build design expects image repository, tag, digest, and commit SHA to be recorded.

The Deployment Service implementation uses `image_repository@image_digest` in the generated Deployment manifest. This avoids relying only on a mutable image tag when selecting the image to run.

### 10.7 GitOps-based deployment configuration

The Deployment Service writes desired Kubernetes configuration to Git rather than directly applying resources to the cluster.

Argo CD is responsible for observing the repository and reconciling Kubernetes state. This separates manifest generation and versioning from cluster reconciliation.

### 10.8 Control plane and runtime plane separation

The original architecture separates the platform's own services and supporting infrastructure from user workloads.

This supports isolation and reduces the chance that a user workload affects the platform control services or other tenants. The exact enforcement mechanisms must be confirmed from the Kubernetes and infrastructure configuration.

### 10.9 One shared Gateway attachment model

The Deployment Service generates HTTPRoutes that reference an existing Gateway. It does not create a Gateway for each application.

This design allows application-specific host routing to share an existing platform entry point. The Gateway's installation, address, exposure, and security configuration belong to the platform infrastructure, not to the Deployment Service.

---

## 11. Technology Responsibilities

The following table separates technologies named in the supplied design and implementation documents from technologies whose final deployment was not independently verified.

| Area | Technology | Role / evidence |
|---|---|---|
| Frontend | Web frontend | Developer-facing UI; repository source not inspected here |
| Backend API | Django / Django REST Framework | Explicitly documented for Deployment Service; also specified for Application and Build service designs |
| Application Service | PostgreSQL | Specified in the Application Service design |
| Build Service | PostgreSQL | Specified in the Build Service design |
| Messaging | Celery | Specified for asynchronous Application-to-Build handoff in design documents |
| Broker | Redis-compatible broker | Specified in Application and Build service designs |
| Authentication | JWT / RS256 | Specified in service design; RS256 public-key verification confirmed in Deployment Service README |
| Manifest rendering | Jinja2 | Confirmed in Deployment Service README |
| GitOps hosting | Gitea | Confirmed in Deployment Service README |
| Git operations | Git CLI | Confirmed in Deployment Service README |
| Reconciliation | Argo CD | Described as separately configured to watch the GitOps repository |
| Runtime | Kubernetes | Target for generated application resources |
| Traffic routing | Gateway API `HTTPRoute` | Confirmed in Deployment Service template list and README |
| Infrastructure provisioning | Terraform | Dedicated repository exists; exact resources not verified here |
| Build execution | Jenkins / GitHub Actions / BuildKit / Kaniko | Alternatives discussed in Build Service design; final selection not verified |
| Container registry | Docker Hub / ECR / Harbor or another registry | Registry options discussed in design; final selection not verified |

---

## 12. Current Implementation Status and Verification Boundaries

This section is deliberately explicit about what the supplied materials establish.

### 12.1 Confirmed by the supplied Deployment Service v1 README

- Deployment Service is implemented with Django and Django REST Framework.
- It accepts already-built image artifacts.
- It verifies RS256 JWTs using a public key.
- It owns Artifact, Deployment, and DeploymentRevision records.
- It generates Namespace, Deployment, Service, HTTPRoute, and Kustomization manifests using Jinja2.
- It writes manifests to a Gitea-hosted GitOps repository using Git operations.
- It uses the image digest in the Kubernetes image reference.
- A successful Git push results in the `SYNCING` status.
- It does not call the Kubernetes API or Argo CD API.
- It does not observe application health.
- Application Service and Build Service integration is not implemented in the documented v1; artifacts are registered manually.

### 12.2 Specified by design documents, but not independently verified against service source

- Application Service publishes `builds.start_build` messages through Celery/Redis.
- Build Service consumes build requests from the `build` queue.
- Build Service uses a full application configuration snapshot.
- Build Service reports results through an authenticated HTTP callback to Application Service.
- Build Service generates Dockerfiles from templates and builds/pushes container images.
- Build Service notifies Deployment Service after a successful build.

These are design contracts and architecture descriptions. They must not be presented as verified production behavior without inspecting the corresponding source code.

### 12.3 Not verified from the available source material

- Current Auth Service implementation and token configuration.
- Current frontend implementation beyond the supplied endpoint contract.
- Current Build Service execution engine and actual worker behavior.
- Actual integration between Application Service, Build Service, and Deployment Service.
- Actual container registry and image publishing configuration.
- Terraform-provisioned cloud resources and network topology.
- Kubernetes cluster provisioning and node configuration.
- Full GitOps repository structure and Argo CD application configuration.
- CI/CD workflows and their exact triggers.
- Runtime health checks and public application availability.

### 12.4 Status interpretation

| Event | What it proves | What it does not prove |
|---|---|---|
| Build request returns `202 QUEUED` | The Application API accepted the build request according to its contract | That a worker started or that an image exists |
| Build status becomes `READY` | The Application API reports a successful build according to its contract | That the image was deployed |
| Artifact is registered | Deployment Service has stored the artifact metadata | That the registry image was checked or deployed |
| Deployment API returns `202` with `SYNCING` | The GitOps commit and push succeeded | That Argo CD synchronized or Kubernetes is healthy |
| Argo CD reports Synced | Argo CD reconciled the configured desired state | That the application is necessarily serving correctly |
| Application health check succeeds | The application passed the relevant health check | That every future request will succeed |

The Deployment Service v1 implementation does not perform the final Argo CD or application-health observations.

---

## 13. Final Architecture Summary

DevyOpsy is designed as a PaaS that separates developer-facing application management from the infrastructure and deployment mechanisms behind it.

The frontend communicates with the Auth, Application, and Deployment APIs. Auth owns user identity and issues JWTs. Application Service owns application metadata and the build-request contract. Build Service is designed to turn source code into an immutable container image. Deployment Service accepts an image artifact, renders Kubernetes manifests, and pushes those manifests to a Gitea-hosted GitOps repository. Argo CD is separately configured to reconcile the repository into Kubernetes, where the application workload is exposed through a Service and an HTTPRoute attached to an existing Gateway.

The most important current boundary is the Deployment Service v1 behavior: it completes its work at the Git push. It does not directly deploy to Kubernetes, call Argo CD, or determine application health. In the documented v1, the handoff from build output to Deployment Service is manual rather than an automated integration.

```mermaid
flowchart TB
    DEV[Developer] --> FE[Frontend]

    FE --> AUTH[Auth Service]
    FE --> APP[Application Service]
    FE --> DEP[Deployment Service]

    APP -. "Designed async build contract" .-> REDIS[(Redis / Celery)]
    REDIS -.-> BUILD[Build Service]
    BUILD -. "Designed result callback" .-> APP

    BUILD -. "Successful artifact handoff described in design;<br/>not integrated in Deployment Service v1" .-> ART[Artifact]
    FE -->|"Manual artifact registration in v1"| DEP
    ART --> DEP

    DEP -->|"Jinja2 manifests + Git push"| GITEA[Gitea GitOps Repository]
    GITEA -->|"External Argo CD reconciliation"| ARGO[Argo CD]
    ARGO --> K8S[Kubernetes]
    K8S --> NS[Application Namespace]
    NS --> POD[Application Deployment / Pods]
    POD --> SVC[Service]
    SVC --> HTTP[HTTPRoute]
    HTTP --> GW[Existing Gateway]
    GW --> URL[Application Hostname]
```

---

## 14. Source Material and Scope

This document was prepared from the following supplied files:

- `Pasted markdown(9).md` — original system architecture and design document.
- `Pasted markdown(10).md` — Application Service architecture and build integration contract.
- `Pasted markdown (2).md` — Build Service architecture, build lifecycle, and integration contracts.
- `README.md` — Deployment Service v1 implementation documentation.
- `FRONTEND_ENDPOINTS.md` — frontend-facing API endpoints and known session behavior.

Repository URLs supplied for the project:

- Frontend: https://github.com/7ussen2del/DevyOpsy-frontend
- Auth Service: https://github.com/7ussen2del/auth-service
- Application Service: https://github.com/7ussen2del/application-service
- Build Service: https://github.com/7ussen2del/build-service
- Deployment Service: https://github.com/7ussen2del/deployment-service
- GitOps: https://github.com/7ussen2del/GitOps-Deploy
- Infrastructure: https://github.com/7ussen2del/DevyOpsy-Infra

**Repository inspection status:** the supplied documents provide detailed architecture and Deployment Service v1 behavior, but the repository source for all seven projects was not directly inspected while preparing this file. In particular, the Terraform and GitOps implementations are not described beyond what the supplied Deployment Service README states. Any future update should verify those areas against their actual source before adding concrete infrastructure or CI/CD claims.
