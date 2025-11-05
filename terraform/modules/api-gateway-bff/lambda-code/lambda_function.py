import json
import boto3 # type: ignore
import os
import logging

logger = logging.getLogger()
logger.setLevel(logging.INFO)

sns_client = boto3.client('sns')
SNS_TOPIC_ARN = os.environ.get('SNS_TOPIC_ARN')
#HEALTH CHECK
#https://2jza0o4ei6.execute-api.us-east-1.amazonaws.com/dev/notify/health
def lambda_handler(event, context):
    logger.info(f"Evento recibido: {json.dumps(event)}")
    
    try:
        path = event.get('path', '/')
        http_method = event.get('httpMethod', 'GET')
        
        logger.info(f"Request - Method: {http_method}, Path: {path}")
        
        if path == '/notify/health' and http_method == 'GET':
            return create_response(200, {
                'status': 'healthy',
                'service': 'BFF Email Service (Lambda + API Gateway)',
                'version': '3.0',
                'auto_scaling': 'enabled'
            })
        
        elif path == '/notify/email' and http_method == 'POST':
            try:
                body = json.loads(event.get('body', '{}'))
                return send_email_to_sns(body)
            except json.JSONDecodeError:
                return create_response(400, {
                    'error': 'Invalid JSON in request body'
                })
        
        else:
            return create_response(404, {
                'error': 'Not Found',
                'path': path,
                'method': http_method,
                'available_endpoints': [
                    'GET /notify/health',
                    'POST /notify/email'
                ]
            })
            
    except Exception as e:
        logger.error(f"Error: {str(e)}")
        return create_response(500, {
            'error': str(e),
            'message': 'Internal server error'
        })

def send_email_to_sns(email_data):
    logger.info(f"Enviando email a SNS: {email_data}")
    
    to_email = email_data.get('to')
    subject = email_data.get('subject')
    body = email_data.get('body')
    
    if not all([to_email, subject, body]):
        return create_response(400, {
            'error': 'Missing required fields',
            'required': ['to', 'subject', 'body']
        })
    
    try:
        response = sns_client.publish(
            TopicArn=SNS_TOPIC_ARN,
            Message=body,
            Subject=subject,
            MessageAttributes={
                'to': {
                    'DataType': 'String',
                    'StringValue': to_email
                },
                'subject': {
                    'DataType': 'String',
                    'StringValue': subject
                }
            }
        )
        
        logger.info(f"Email enviado a SNS. MessageId: {response['MessageId']}")
        
        return create_response(200, {
            'message': 'Email enviado a la cola de procesamiento',
            'messageId': response['MessageId'],
            'to': to_email,
            'subject': subject
        })
        
    except Exception as e:
        logger.error(f"Error publicando en SNS: {str(e)}")
        return create_response(500, {
            'error': 'Error enviando email',
            'details': str(e)
        })

def create_response(status_code, body):
    return {
        'statusCode': status_code,
        'headers': {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type'
        },
        'body': json.dumps(body)
    }