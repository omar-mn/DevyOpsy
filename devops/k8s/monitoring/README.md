# Monitoring

This stack is deployed by the existing Argo CD application from the root k8s/kustomization.yaml.
All services are internal ClusterIP services. Access the UIs through port-forwarding for now.

## Components

- Prometheus: scrape and rule evaluation, 7-day retention, 20Gi EBS gp3 PVC
- Alertmanager: Gmail SMTP notifications, 2Gi EBS gp3 PVC
- Grafana: persistent settings and Git-provisioned dashboards, 5Gi EBS gp3 PVC
- Node Exporter: DaemonSet for host CPU, memory, filesystem and network metrics
- kube-state-metrics: Kubernetes object state metrics
- Kubelet and cAdvisor: scraped through the Kubernetes API proxy
- PostgreSQL Exporter: one exporter for each platform database (auth, application, build and deployment)
- Redis Exporter: scrapes the existing redis service in namespace app

The PostgreSQL exporters reuse the existing database passwords from AWS Secrets Manager. They do not expose database credentials in Git.

## AWS Secrets Manager

Create or update the JSON secret autodeploy/prod/monitor in us-east-1 with these properties:

- GRAFANA_ADMIN_PASSWORD: Grafana admin password
- GMAIL_APP_PASSWORD: Gmail App Password (not the normal Gmail account password)

The ExternalSecrets in this directory create the Kubernetes Secrets consumed by Grafana and Alertmanager. The four PostgreSQL exporter ExternalSecrets read the same database password properties already used by the application workloads.

## Gmail recipient

Edit alertmanager/alertmanager.yml and replace:

- YOUR_GMAIL_ADDRESS with the Gmail account used for SMTP authentication and sender
- YOUR_ALERT_EMAIL with the address that should receive alerts

Gmail SMTP uses smtp.gmail.com:587 with TLS. Generate an App Password for the Gmail account and store it only in AWS Secrets Manager.

## Access

    kubectl -n monitoring port-forward svc/prometheus 9090:9090
    kubectl -n monitoring port-forward svc/alertmanager 9093:9093
    kubectl -n monitoring port-forward svc/grafana 3000:3000

Open Prometheus at http://localhost:9090, Alertmanager at http://localhost:9093, and Grafana at http://localhost:3000.

## Alerts

Only node/server alerts are configured:

- Node CPU usage above 85% for 10 minutes
- Node memory usage above 85% for 10 minutes
- Root filesystem usage above 90% for 10 minutes
- Kubernetes node Ready condition is false for 5 minutes

No pod, deployment, database, Redis, Celery, or application alerts are configured.

## Application metrics

The current platform Services expose their application HTTP ports, but the manifests do not declare a Prometheus metrics endpoint. Prometheus therefore does not scrape those HTTP endpoints as metrics.

The user-applications job uses Kubernetes service discovery and automatically scrapes Services annotated with:

    metadata:
      annotations:
        prometheus.io/scrape: "true"
        prometheus.io/path: /metrics

The Service must expose a port named metrics. Pod labels app_id and environment are copied to Prometheus labels when present. This allows applications to opt in without hardcoding per-application targets.

Django/Flask/Node.js applications still need actual instrumentation and a metrics endpoint before this job can collect application metrics.

## Notes

- The stack uses the existing app-gp3 StorageClass. It must exist before the PVCs are provisioned.
- Prometheus and Grafana are not exposed through the Gateway or public ALB.
- Grafana's Prometheus data source and dashboards are provisioned automatically from Git.
- SonarQube's PostgreSQL database is not included in the exporters yet because its current credential Secret is managed separately and is not represented by the platform's AWS Secrets Manager ExternalSecret mappings.
