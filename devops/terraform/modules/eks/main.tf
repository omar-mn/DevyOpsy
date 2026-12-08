
resource "aws_eks_cluster" "k8s" {
  name     = var.cluster_name
  role_arn = var.role_arn["eks-role"]
  version  = var.cluster_version

  access_config {
    authentication_mode = var.authentication_mode
  }
  upgrade_policy {
    support_type = "STANDARD"
  }

  vpc_config {
    subnet_ids              = var.subnet_ids
    endpoint_private_access = true
    endpoint_public_access  = true
  }
}

resource "aws_eks_node_group" "node_groups" {
  for_each = var.node_groups

  cluster_name    = aws_eks_cluster.k8s.name
  node_group_name = "${var.cluster_name}-${each.key}"
  node_role_arn   = var.role_arn["ng-role"]

  subnet_ids     = var.subnet_ids
  instance_types = each.value.instance_types
  capacity_type  = "ON_DEMAND"

  scaling_config {
    desired_size = each.value.desired_size
    max_size     = each.value.max_size
    min_size     = each.value.min_size
  }

  update_config {
    max_unavailable = var.max_unavailable
  }

  labels = each.value.labels

  dynamic "taint" {
    for_each = each.value.taints

    content {
      key    = taint.value.key
      value  = taint.value.value
      effect = taint.value.effect
    }
  }

  tags = {
    Name      = "${var.cluster_name}-${each.key}"
    NodeGroup = each.key
  }
}


resource "aws_eks_addon" "addons" {
  for_each = var.eks_addons

  cluster_name = aws_eks_cluster.k8s.name
  addon_name   = each.value

  resolve_conflicts_on_create = "OVERWRITE"
  resolve_conflicts_on_update = "PRESERVE"

  depends_on = [
    aws_eks_node_group.node_groups
  ]
}

