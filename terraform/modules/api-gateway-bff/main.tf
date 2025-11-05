data "archive_file" "lambda_bff" {
  type        = "zip"
  source_dir  = "${path.module}/lambda-code"
  output_path = "${path.module}/lambda-bff.zip"
}

resource "aws_cloudwatch_log_group" "lambda_bff" {
  name              = "/aws/lambda/${var.project_name}-${var.environment}-bff"
  retention_in_days = 7

  tags = {
    Name        = "${var.project_name}-${var.environment}-lambda-bff-logs"
    Project     = var.project_name
    Environment = var.environment
  }
}

resource "aws_iam_role" "lambda_bff" {
  name = "${var.project_name}-${var.environment}-lambda-bff-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action = "sts:AssumeRole"
      Effect = "Allow"
      Principal = {
        Service = "lambda.amazonaws.com"
      }
    }]
  })

  tags = {
    Name        = "${var.project_name}-${var.environment}-lambda-bff-role"
    Project     = var.project_name
    Environment = var.environment
  }
}

resource "aws_iam_role_policy" "lambda_bff" {
  name = "${var.project_name}-${var.environment}-lambda-bff-policy"
  role = aws_iam_role.lambda_bff.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "logs:CreateLogGroup",
          "logs:CreateLogStream",
          "logs:PutLogEvents"
        ]
        Resource = "arn:aws:logs:*:*:*"
      },
      {
        Effect = "Allow"
        Action = [
          "sns:Publish"
        ]
        Resource = var.sns_topic_arn
      }
    ]
  })
}

resource "aws_iam_role" "api_gateway_cloudwatch" {
  name = "${var.project_name}-${var.environment}-api-gateway-cloudwatch"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action = "sts:AssumeRole"
      Effect = "Allow"
      Principal = {
        Service = "apigateway.amazonaws.com"
      }
    }]
  })
}

resource "aws_iam_role_policy_attachment" "api_gateway_cloudwatch" {
  role       = aws_iam_role.api_gateway_cloudwatch.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonAPIGatewayPushToCloudWatchLogs"
}

resource "aws_api_gateway_account" "main" {
  cloudwatch_role_arn = aws_iam_role.api_gateway_cloudwatch.arn
}
# LAMBDA FUNCTION (Target/Backend)
resource "aws_lambda_function" "bff" {
  filename         = data.archive_file.lambda_bff.output_path
  function_name    = "${var.project_name}-${var.environment}-bff"
  role             = aws_iam_role.lambda_bff.arn
  handler          = "lambda_function.lambda_handler"
  runtime          = "python3.11"
  timeout          = 30
  memory_size      = 256
  source_code_hash = data.archive_file.lambda_bff.output_base64sha256

  environment {
    variables = {
      SNS_TOPIC_ARN = var.sns_topic_arn
      ENVIRONMENT   = var.environment
    }
  }

  tags = {
    Name        = "${var.project_name}-${var.environment}-bff"
    Project     = var.project_name
    Environment = var.environment
  }
}
#AUTO SCALING (Concurrency) Lambda escala auto sin configuracion adicional
resource "aws_lambda_function_event_invoke_config" "bff" {
  function_name = aws_lambda_function.bff.function_name
  
  maximum_retry_attempts = 0
}

#API gateway para reemplazo del alb
resource "aws_api_gateway_rest_api" "bff_api" {
  name        = "${var.project_name}-${var.environment}-bff-api"
  description = "API Gateway para BFF con Auto Scaling"

  endpoint_configuration {
    types = ["REGIONAL"]
  }

  tags = {
    Name        = "${var.project_name}-${var.environment}-bff-api"
    Project     = var.project_name
    Environment = var.environment
  }
}

resource "aws_api_gateway_resource" "proxy" {
  rest_api_id = aws_api_gateway_rest_api.bff_api.id
  parent_id   = aws_api_gateway_rest_api.bff_api.root_resource_id
  path_part   = "{proxy+}"
}

resource "aws_api_gateway_method" "proxy" {
  rest_api_id   = aws_api_gateway_rest_api.bff_api.id
  resource_id   = aws_api_gateway_resource.proxy.id
  http_method   = "ANY"
  authorization = "NONE"
}

resource "aws_api_gateway_integration" "lambda" {
  rest_api_id = aws_api_gateway_rest_api.bff_api.id
  resource_id = aws_api_gateway_method.proxy.resource_id
  http_method = aws_api_gateway_method.proxy.http_method

  integration_http_method = "POST"
  type                    = "AWS_PROXY"
  uri                     = aws_lambda_function.bff.invoke_arn
}

resource "aws_api_gateway_method" "proxy_root" {
  rest_api_id   = aws_api_gateway_rest_api.bff_api.id
  resource_id   = aws_api_gateway_rest_api.bff_api.root_resource_id
  http_method   = "ANY"
  authorization = "NONE"
}

resource "aws_api_gateway_integration" "lambda_root" {
  rest_api_id = aws_api_gateway_rest_api.bff_api.id
  resource_id = aws_api_gateway_method.proxy_root.resource_id
  http_method = aws_api_gateway_method.proxy_root.http_method

  integration_http_method = "POST"
  type                    = "AWS_PROXY"
  uri                     = aws_lambda_function.bff.invoke_arn
}

resource "aws_api_gateway_deployment" "bff" {
  depends_on = [
    aws_api_gateway_integration.lambda,
    aws_api_gateway_integration.lambda_root,
  ]

  rest_api_id = aws_api_gateway_rest_api.bff_api.id

  lifecycle {
    create_before_destroy = true
  }
}

resource "aws_api_gateway_stage" "bff" {
  deployment_id = aws_api_gateway_deployment.bff.id
  rest_api_id   = aws_api_gateway_rest_api.bff_api.id
  stage_name    = var.environment

  tags = {
    Name        = "${var.project_name}-${var.environment}-bff-stage"
    Project     = var.project_name
    Environment = var.environment
  }
}

#THROTTLING (Rate Limiting)
resource "aws_api_gateway_method_settings" "bff" {
  rest_api_id = aws_api_gateway_rest_api.bff_api.id
  stage_name  = aws_api_gateway_stage.bff.stage_name
  method_path = "*/*"

  settings {
    throttling_burst_limit = 100 #ampliacion
    throttling_rate_limit  = 50 #Tasa
    logging_level          = "INFO"
    data_trace_enabled     = true
    metrics_enabled        = true
  }

  depends_on = [aws_api_gateway_account.main]
}

resource "aws_lambda_permission" "api_gateway" {
  statement_id  = "AllowAPIGatewayInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.bff.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_api_gateway_rest_api.bff_api.execution_arn}/*/*"
}

resource "aws_cloudwatch_metric_alarm" "lambda_errors" {
  alarm_name          = "${var.project_name}-${var.environment}-lambda-errors"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = "1"
  metric_name         = "Errors"
  namespace           = "AWS/Lambda"
  period              = "300"
  statistic           = "Sum"
  threshold           = "10"
  alarm_description   = "Alarma cuando Lambda tiene más de 10 errores"

  dimensions = {
    FunctionName = aws_lambda_function.bff.function_name
  }

  tags = {
    Name        = "${var.project_name}-${var.environment}-lambda-errors"
    Project     = var.project_name
    Environment = var.environment
  }
}

resource "aws_cloudwatch_metric_alarm" "api_gateway_5xx" {
  alarm_name          = "${var.project_name}-${var.environment}-api-5xx"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = "1"
  metric_name         = "5XXError"
  namespace           = "AWS/ApiGateway"
  period              = "300"
  statistic           = "Sum"
  threshold           = "10"
  alarm_description   = "Alarma cuando API Gateway tiene más de 10 errores 5XX"

  dimensions = {
    ApiName = aws_api_gateway_rest_api.bff_api.name
  }

  tags = {
    Name        = "${var.project_name}-${var.environment}-api-5xx"
    Project     = var.project_name
    Environment = var.environment
  }
}