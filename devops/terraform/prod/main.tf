
module "vpc" {
  source = "../modules/vpc"

  project_name         = var.project_name
  environment          = var.environment
  vpc_cidr             = var.vpc_cidr
  azs                  = var.azs
  public_subnet_cidrs  = var.public_subnet_cidrs
  private_subnet_cidrs = var.private_subnet_cidrs
  cluster_name         = var.cluster_name
}


module "eks" {
  source = "../modules/eks"

  cluster_name        = var.cluster_name
  cluster_version     = var.cluster_version
  authentication_mode = var.authentication_mode
  max_unavailable     = var.max_unavailable

  subnet_ids = module.vpc.private_subnet_ids
  role_arn   = module.iam.iam_role_arns


  node_groups = var.node_groups
  eks_addons  = var.eks_addons

  depends_on = [module.iam, module.vpc]
}

resource "aws_eks_pod_identity_association" "lb_controller" {
  cluster_name    = module.eks.cluster_name
  namespace       = "kube-system"
  service_account = "aws-load-balancer-controller"
  role_arn        = module.iam.load_balancer_controller_role_arn
}

resource "aws_eks_pod_identity_association" "ebs_csi_controller" {
  cluster_name    = module.eks.cluster_name
  namespace       = "kube-system"
  service_account = "ebs-csi-controller-sa"
  role_arn        = module.iam.ebs_csi_role_arn

  depends_on = [module.iam]
}
resource "aws_eks_access_entry" "github_actions" {
  cluster_name  = module.eks.cluster_name
  principal_arn = module.iam.github_actions_role_arn
  type          = "STANDARD"
}

resource "aws_eks_access_policy_association" "github_actions_deploy" {
  cluster_name  = module.eks.cluster_name
  principal_arn = module.iam.github_actions_role_arn
  policy_arn    = "arn:aws:eks::aws:cluster-access-policy/AmazonEKSEditPolicy"

  access_scope {
    type       = "namespace"
    namespaces = ["default", "autodeploy"]
  }

  depends_on = [aws_eks_access_entry.github_actions]
}

resource "aws_eks_access_entry" "cluster_admin" {
  cluster_name  = module.eks.cluster_name
  principal_arn = module.iam.eks_admin_role_arn
  type          = "STANDARD"
}

resource "aws_eks_access_policy_association" "cluster_admin" {
  cluster_name  = module.eks.cluster_name
  principal_arn = aws_eks_access_entry.cluster_admin.principal_arn
  policy_arn    = "arn:aws:eks::aws:cluster-access-policy/AmazonEKSClusterAdminPolicy"

  access_scope {
    type = "cluster"
  }

  depends_on = [aws_eks_access_entry.cluster_admin]
}

resource "aws_eks_pod_identity_association" "external_secrets" {
  cluster_name    = module.eks.cluster_name
  namespace       = "external-secrets"
  service_account = "external-secrets"
  role_arn        = module.iam.external_secrets_role_arn
}

locals {
  platform_repos = {
    frontend            = "autodeploy/frontend"
    auth_service        = "autodeploy/auth-service"
    application_service = "autodeploy/application-service"
    build_service       = "autodeploy/build-service"
    deploy_service      = "autodeploy/deploy-service"
  }
}

module "ecr_repository" {
  for_each             = local.platform_repos
  source               = "../modules/ecr"
  repo_name            = each.value
  environment          = var.environment
  image_tag_mutability = var.image_tag_mutability
  force_delete         = var.force_delete
  max_image_count      = var.max_image_count
}

module "iam" {
  source                   = "../modules/iam"
  environment              = var.environment
  github_allowed_subs      = var.github_allowed_subs
  ecr_repo_arns            = [for v in module.ecr_repository : v.repository_arn]
  eks_cluster_name         = var.cluster_name
  iam_roles                = var.iam_roles
  role_attachments         = var.role_attachments
  eks_admin_principal_arns = var.eks_admin_principal_arns
}

module "secrets" {
  source       = "../modules/secrets"
  project_name = var.project_name
  environment  = var.environment
  secrets      = var.secrets
}


module "acm" {
  source                    = "../modules/acm"
  project_name              = var.project_name
  environment               = var.environment
  domain_name               = var.domain_name
  subject_alternative_names = var.subject_alternative_names
}