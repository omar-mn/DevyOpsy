variable "environment" {
  type        = string
  default     = "prod"
  description = "Deployment environment name"
}

variable "github_allowed_subs" {
  type        = list(string)
  description = "List of allowed GitHub OIDC subject (sub) claims for the platform repositories"
}

variable "ecr_repo_arns" {
  type        = list(string)
  description = "List of ECR repository ARNs that GitHub Actions is allowed to push/pull images to"
}

variable "iam_roles" {
  description = "IAM Roles and their trust relationships"

  type = map(object({
    name    = string
    actions = set(string)
    service = string
  }))
}

variable "role_attachments" {
  description = "Managed policies attached to IAM roles"

  type = map(object({
    role_key   = string
    policy_arn = string
  }))
}

variable "eks_cluster_name" {
  type        = string
  default     = ""
  description = "EKS cluster name to grant GitHub Actions eks:DescribeCluster access (leave empty to disable)"
}


variable "eks_admin_principal_arns" {
  description = "IAM User or Role ARNs allowed to assume the EKS Admin role"
  type        = list(string)
}