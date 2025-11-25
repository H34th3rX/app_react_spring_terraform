output "sns_topic_arn" {
  description = "ARN del SNS Topic"
  value       = aws_sns_topic.email_topic.arn
}

output "sqs_queue_url" {
  description = "URL de la SQS Queue"
  value       = aws_sqs_queue.email_queue.url
}

output "api_gateway_url" {
  description = "URL del API Gateway"
  value       = "${aws_api_gateway_stage.email_stage.invoke_url}/email"
}

output "api_key" {
  description = "API Key para el API Gateway"
  value       = aws_api_gateway_api_key.email_api_key.value
  sensitive   = true
}

output "lambda_function_name" {
  description = "Nombre de la función Lambda"
  value       = aws_lambda_function.email_processor.function_name
}

output "api_gateway_id" {
  description = "ID del API Gateway"
  value       = aws_api_gateway_rest_api.email_api.id
}

output "lambda_function_arn" {
  description = "ARN de la función Lambda de email"
  value       = aws_lambda_function.email_processor.arn
}