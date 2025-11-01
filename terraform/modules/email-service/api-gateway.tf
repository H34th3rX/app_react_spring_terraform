resource "aws_api_gateway_rest_api" "email_api" {
  name        = "${var.project_name}-${var.environment}-email-api"
  description = "REST API para servicio de emails"

  endpoint_configuration {
    types = ["REGIONAL"]
  }

  tags = {
    Project     = var.project_name
    Environment = var.environment
    Service     = "api-gateway"
  }
}

# Resource para el endpoint de email
resource "aws_api_gateway_resource" "email_resource" {
  rest_api_id = aws_api_gateway_rest_api.email_api.id
  parent_id   = aws_api_gateway_rest_api.email_api.root_resource_id
  path_part   = "email"
}

# Method POST
resource "aws_api_gateway_method" "email_method" {
  rest_api_id   = aws_api_gateway_rest_api.email_api.id
  resource_id   = aws_api_gateway_resource.email_resource.id
  http_method   = "POST"
  authorization = "NONE"
  api_key_required = true
}

# IAM Role para API Gateway
resource "aws_iam_role" "api_gateway_sns_role" {
  name = "${var.project_name}-${var.environment}-api-gateway-sns-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRole"
        Effect = "Allow"
        Principal = {
          Service = "apigateway.amazonaws.com"
        }
      }
    ]
  })
}

# IAM Policy para permitir publicar en SNS
resource "aws_iam_role_policy" "api_gateway_sns_policy" {
  name = "${var.project_name}-${var.environment}-api-gateway-sns-policy"
  role = aws_iam_role.api_gateway_sns_role.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = "sns:Publish"
        Resource = aws_sns_topic.email_topic.arn
      }
    ]
  })
}

# Integration con SNS
resource "aws_api_gateway_integration" "email_integration" {
  rest_api_id = aws_api_gateway_rest_api.email_api.id
  resource_id = aws_api_gateway_resource.email_resource.id
  http_method = aws_api_gateway_method.email_method.http_method

  integration_http_method = "POST"
  type                    = "AWS"
  uri                     = "arn:aws:apigateway:${var.aws_region}:sns:action/Publish"
  credentials             = aws_iam_role.api_gateway_sns_role.arn

  # Mapear los parámetros de entrada a SNS
  request_parameters = {
    "integration.request.header.Content-Type" = "'application/x-www-form-urlencoded'"
  }

  # Template para transformar el request
  request_templates = {
    "application/json" = <<EOF
#set($inputRoot = $input.path('$'))
Action=Publish
&TopicArn=$util.urlEncode('${aws_sns_topic.email_topic.arn}')
&Message=$util.urlEncode($inputRoot.body)
&MessageAttributes.entry.1.Name=subject
&MessageAttributes.entry.1.Value.DataType=String
&MessageAttributes.entry.1.Value.StringValue=$util.urlEncode($inputRoot.subject)
&MessageAttributes.entry.2.Name=to
&MessageAttributes.entry.2.Value.DataType=String
&MessageAttributes.entry.2.Value.StringValue=$util.urlEncode($inputRoot.to)
EOF
  }
}

# Method Response
resource "aws_api_gateway_method_response" "email_method_response" {
  rest_api_id = aws_api_gateway_rest_api.email_api.id
  resource_id = aws_api_gateway_resource.email_resource.id
  http_method = aws_api_gateway_method.email_method.http_method
  status_code = "200"

  response_models = {
    "application/json" = "Empty"
  }
}

# Integration Response
resource "aws_api_gateway_integration_response" "email_integration_response" {
  rest_api_id = aws_api_gateway_rest_api.email_api.id
  resource_id = aws_api_gateway_resource.email_resource.id
  http_method = aws_api_gateway_method.email_method.http_method
  status_code = aws_api_gateway_method_response.email_method_response.status_code

  response_templates = {
    "application/json" = <<EOF
#set($inputRoot = $input.path('$'))
{
  "message": "Email enviado a la cola de procesamiento",
  "messageId": "$inputRoot.PublishResponse.PublishResult.MessageId"
}
EOF
  }

  depends_on = [aws_api_gateway_integration.email_integration]
}

# Deployment
resource "aws_api_gateway_deployment" "email_deployment" {
  depends_on = [
    aws_api_gateway_integration.email_integration,
    aws_api_gateway_method_response.email_method_response,
    aws_api_gateway_integration_response.email_integration_response
  ]

  rest_api_id = aws_api_gateway_rest_api.email_api.id

  lifecycle {
    create_before_destroy = true
  }
}

# Stage - NUEVO RECURSO AGREGADO
resource "aws_api_gateway_stage" "email_stage" {
  deployment_id = aws_api_gateway_deployment.email_deployment.id
  rest_api_id   = aws_api_gateway_rest_api.email_api.id
  stage_name    = var.environment

  tags = {
    Project     = var.project_name
    Environment = var.environment
    Service     = "api-gateway"
  }
}

# API Key
resource "aws_api_gateway_api_key" "email_api_key" {
  name = "${var.project_name}-${var.environment}-email-api-key"
  
  tags = {
    Project     = var.project_name
    Environment = var.environment
    Service     = "api-gateway"
  }
}

# Usage Plan
resource "aws_api_gateway_usage_plan" "email_usage_plan" {
  name = "${var.project_name}-${var.environment}-email-usage-plan"

  api_stages {
    api_id = aws_api_gateway_rest_api.email_api.id
    stage  = aws_api_gateway_stage.email_stage.stage_name
  }

  throttle_settings {
    burst_limit = 100
    rate_limit  = 100
  }

  tags = {
    Project     = var.project_name
    Environment = var.environment
    Service     = "api-gateway"
  }
}

# Usage Plan Key
resource "aws_api_gateway_usage_plan_key" "email_usage_plan_key" {
  key_id        = aws_api_gateway_api_key.email_api_key.id
  key_type      = "API_KEY"
  usage_plan_id = aws_api_gateway_usage_plan.email_usage_plan.id
}