terraform {
  required_version = ">= 1.0"
  
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = ">= 5.0, < 6.0" 
    }
    archive = {
      source  = "hashicorp/archive"
      version = "~> 2.0"
    }
  }

  backend "local" {
    path = "terraform.tfstate"
  }
}

provider "aws" {
  region = var.aws_region
}

module "email_service" {
  source = "../../modules/email-service"
  
  project_name = var.project_name
  environment  = var.environment
  aws_region   = var.aws_region
}

module "api_gateway_bff" {
  source = "../../modules/api-gateway-bff"
  
  project_name  = var.project_name
  environment   = var.environment
  aws_region    = var.aws_region
  sns_topic_arn = module.email_service.sns_topic_arn
}

module "eventbridge_scheduler" {
  source = "../../modules/eventbridge-scheduler"
  
  project_name         = var.project_name
  environment          = var.environment
  lambda_function_name = module.email_service.lambda_function_name
  lambda_function_arn  = module.email_service.lambda_function_arn
  schedule_minutes     = var.eventbridge_schedule_minutes
  test_email           = var.eventbridge_test_email
}

module "monitoring" {
  source = "../../modules/monitoring"
  
  project_name         = var.project_name
  environment          = var.environment
  aws_region           = var.aws_region
  lambda_function_name = module.api_gateway_bff.lambda_function_name
  api_gateway_name     = module.api_gateway_bff.api_gateway_name
}