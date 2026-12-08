data "aws_iam_policy_document" "eks_admin_trust" {
  statement {
    sid     = "AllowAdminsAssumeRole"
    effect  = "Allow"
    actions = ["sts:AssumeRole"]

    principals {
      type        = "AWS"
      identifiers = var.eks_admin_principal_arns
    }
  }
}

resource "aws_iam_role" "eks_admin" {
  name                 = "autodeploy-eks-admin-prod"
  assume_role_policy   = data.aws_iam_policy_document.eks_admin_trust.json
  max_session_duration = 3600

  tags = {
    Environment = "prod"
    ManagedBy   = "terraform"
  }
}

resource "aws_iam_role_policy" "eks_admin_describe" {
  name = "autodeploy-eks-admin-describe"
  role = aws_iam_role.eks_admin.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid      = "AllowDescribeCluster"
        Effect   = "Allow"
        Action   = ["eks:DescribeCluster"]
        Resource = "arn:aws:eks:${data.aws_region.current.name}:${data.aws_caller_identity.current.account_id}:cluster/autodeploy-cluster"
      }
    ]
  })
}