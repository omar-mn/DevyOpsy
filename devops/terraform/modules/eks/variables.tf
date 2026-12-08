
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

variable "subnet_ids" {
  description = "Subnet IDs from VPC module"
  type        = list(string)
}

variable "role_arn" {
  description = "IAM roles for EKS and node groups"
  type        = map(string)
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

variable "eks_addons" {
  type = set(string)
  default = [
    "vpc-cni",
    "coredns",
    "kube-proxy",
    "aws-ebs-csi-driver",
    "eks-pod-identity-agent",
    "aws-secrets-store-csi-driver-provider"
  ]
}