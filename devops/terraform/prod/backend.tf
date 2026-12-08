terraform {
  required_version = ">= 1.10.0"

  backend "s3" {
    bucket       = "autodeploy-tf-state-prod-2026"
    key          = "prod/terraform.tfstate"
    region       = "us-east-1"
    encrypt      = true
    use_lockfile = true
  }
}