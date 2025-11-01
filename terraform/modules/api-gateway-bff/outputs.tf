output "lambda_function_name" {
  description = "Nombre de la función Lambda"
  value       = aws_lambda_function.bff.function_name
}

output "lambda_function_arn" {
  description = "ARN de la función Lambda"
  value       = aws_lambda_function.bff.arn
}

output "lambda_log_group" {
  description = "CloudWatch Log Group"
  value       = aws_cloudwatch_log_group.lambda_bff.name
}

output "api_gateway_url" {
  description = "URL del API Gateway"
  value       = aws_api_gateway_stage.bff.invoke_url
}

output "api_gateway_id" {
  description = "ID del API Gateway"
  value       = aws_api_gateway_rest_api.bff_api.id
}

output "api_gateway_name" {
  description = "Nombre del API Gateway"
  value       = aws_api_gateway_rest_api.bff_api.name
}