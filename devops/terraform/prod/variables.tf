
# IAM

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



variable "aws_region" {
  description = "AWS Region"
  type        = string
  default     = "us-east-1"
}

variable "project_name" {
  description = "Project name"
  type        = string
  default     = "autodeploy"
}

variable "environment" {
  description = "Environment name"
  type        = string
  default     = "prod"
}

variable "azs" {
  description = "Three Availability Zones in the selected region"
  type        = list(string)
  default     = ["us-east-1a", "us-east-1b", "us-east-1c"]
}

variable "vpc_cidr" {
  description = "CIDR block for the VPC"
  type        = string
  default     = "10.0.0.0/16"
}

variable "public_subnet_cidrs" {
  description = "CIDR blocks for the three public subnets"
  type        = list(string)
  default     = ["10.0.0.0/24", "10.0.1.0/24", "10.0.2.0/24"]
}

variable "private_subnet_cidrs" {
  description = "CIDR blocks for the three private subnets"
  type        = list(string)
  default     = ["10.0.16.0/20", "10.0.32.0/20", "10.0.48.0/20"]
}


#EKS

variable "cluster_name" {
  description = "Name of the EKS cluster"
  type        = string
}

variable "cluster_version" {
  description = "Kubernetes version"
  type        = string
}

variable "authentication_mode" {
  description = "EKS authentication mode"
  type        = string
}

variable "max_unavailable" {
  description = "Maximum unavailable nodes during updates"
  type        = number
  default     = 1
}

variable "node_groups" {
  description = "EKS managed node groups configuration"

  type = map(object({
    instance_types = list(string)

    desired_size = number
    min_size     = number
    max_size     = number

    labels = map(string)

    taints = list(object({
      key    = string
      value  = string
      effect = string
    }))
  }))
}

variable "max_image_count" {
  description = "Maximum number of recent images to retain in the ECR repository before expiring older ones."
  type        = number
  default     = 3
}

variable "force_delete" {
  description = "If true, allows deleting the ECR repository even if it still contains images."
  type        = bool
  default     = false
}

variable "image_tag_mutability" {
  description = "Tag mutability setting for the repository. Use IMMUTABLE to prevent overwriting existing image tags, or MUTABLE to allow it."
  type        = string
  default     = "IMMUTABLE"
}

variable "github_allowed_subs" {
  type = list(string)
  default = [
    "repo:7ussen2del@176431014/DevyOpsy-frontend@1482287076:*",
    "repo:7ussen2del@176431014/auth-service@1393869541:*",
    "repo:7ussen2del@176431014/application-service@1393874201:*",
    "repo:7ussen2del@176431014/build-service@1393876317:*",
    "repo:7ussen2del@176431014/deployment-service@1393877361:*"
  ]
}

variable "secrets" {
  type = map(object({
    description = string
  }))
  description = "Application secrets to create in AWS Secrets Manager"
}


variable "domain_name" {
  type        = string
  description = "Primary domain name for the platform"
}

variable "subject_alternative_names" {
  type        = list(string)
  default     = []
  description = "Additional domain names (SANs) for the ACM certificate"
}

variable "eks_addons" {
  type = set(string)
  default = [
    "vpc-cni",
    "coredns",
    "kube-proxy",
    "aws-ebs-csi-driver",
    "eks-pod-identity-agent",
  ]
}


variable "eks_admin_principal_arns" {
  description = "IAM User or Role ARNs allowed to assume the EKS Admin role"
  type        = list(string)
}