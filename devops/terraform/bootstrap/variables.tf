variable "aws_region" {
  description = "AWS Region for the Terraform state bucket"
  type        = string
  default     = "us-east-1"
}

variable "state_bucket_name" {
  description = "Globally unique S3 bucket name for Terraform state"
  type        = string
  default     = "autodeploy-tf-state-prod-2026"
}