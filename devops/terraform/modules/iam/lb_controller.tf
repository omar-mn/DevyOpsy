
data "aws_iam_policy_document" "eks_pod_identity_trust" {
  statement {
    sid     = "AllowEksPodIdentity"
    effect  = "Allow"
    actions = ["sts:AssumeRole", "sts:TagSession"]

    principals {
      type        = "Service"
      identifiers = ["pods.eks.amazonaws.com"]
    }
  }
}

resource "aws_iam_policy" "lb_controller" {
  name        = "autodeploy-alb-controller-${var.environment}"
  description = "Official IAM policy for AWS Load Balancer Controller"

  policy = file(
    "${path.module}/policies/lb_controller_policy.json"
  )

  tags = {
    Environment = var.environment
    ManagedBy   = "terraform"
  }
}

resource "aws_iam_role" "lb_controller" {
  name = "autodeploy-alb-controller-${var.environment}"

  assume_role_policy = data.aws_iam_policy_document.eks_pod_identity_trust.json

  tags = {
    Environment = var.environment
    ManagedBy   = "terraform"
  }
}

resource "aws_iam_role_policy_attachment" "lb_controller" {
  role       = aws_iam_role.lb_controller.name
  policy_arn = aws_iam_policy.lb_controller.arn
}