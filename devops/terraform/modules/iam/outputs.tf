output "github_oidc_provider_arn" {
  value       = aws_iam_openid_connect_provider.github.arn
  description = "ARN of the GitHub Actions OIDC Provider"
}

output "github_actions_role_arn" {
  value       = aws_iam_role.github_actions.arn
  description = "ARN of the shared GitHub Actions IAM Role"
}

output "iam_role_arns" {
  value = {
    for key, role in aws_iam_role.roles :
    key => role.arn
  }
}

output "load_balancer_controller_role_arn" {
  value       = aws_iam_role.lb_controller.arn
  description = "ARN of the AWS Load Balancer Controller IAM Role"
}

output "eks_admin_role_arn" {
  description = "ARN of the IAM role for EKS cluster administrators"
  value       = aws_iam_role.eks_admin.arn
}

output "ebs_csi_role_arn" {
  description = "ARN of the IAM role for EBS CSI driver Pod Identity"
  value       = aws_iam_role.ebs_csi.arn
}

output "external_secrets_role_arn" {
  value = aws_iam_role.external_secrets.arn
}