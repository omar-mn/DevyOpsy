output "cluster_name" {
  value       = aws_eks_cluster.k8s.name
  description = "EKS cluster name"
}

output "cluster_endpoint" {
  value       = aws_eks_cluster.k8s.endpoint
  description = "EKS cluster API server endpoint"
}

output "cluster_certificate_authority_data" {
  value       = aws_eks_cluster.k8s.certificate_authority[0].data
  description = "Base64 encoded certificate data required to communicate with the cluster"
}

output "cluster_security_group_id" {
  value       = aws_eks_cluster.k8s.vpc_config[0].cluster_security_group_id
  description = "Cluster security group created by EKS"
}

output "oidc_issuer" {
  value       = aws_eks_cluster.k8s.identity[0].oidc[0].issuer
  description = "The URL on the EKS cluster for the OIDC identity provider"
}