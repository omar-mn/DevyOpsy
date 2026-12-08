# Grafana

Grafana is provisioned automatically with the Prometheus data source and the DevyOpsy dashboards.

After the pod is ready, port-forward the service:

    kubectl -n monitoring port-forward svc/grafana 3000:3000

Sign in with username admin and the password stored in AWS Secrets Manager as
autodeploy/prod/monitor.GRAFANA_ADMIN_PASSWORD.

The following dashboards are provisioned in the **DevyOpsy** folder:

- **Kubernetes Overview**: node and workload status, pod CPU and memory by namespace, pod phases, and container restarts
- **Node Health**: node CPU, memory, root filesystem, network receive throughput, load average, and disk read throughput
- **Data Services**: PostgreSQL exporter health, active connections, transaction and rollback rates, cache hit ratio, and Redis health, clients, memory, command rate, keyspace hit ratio, and evictions

Dashboards and the Prometheus data source are managed from Git. Kustomize-generated ConfigMaps trigger a Grafana pod rollout when their content changes.

Grafana's SQLite database and settings are stored on the grafana-data PVC.
