import json
import logging
import os
import boto3
from datetime import datetime

logger = logging.getLogger()
logger.setLevel(logging.INFO)

# Cliente SES para enviar emails reales
ses_client = boto3.client('ses', region_name='us-east-1')

def lambda_handler(event, context):
    logger.info(f"Evento recibido: {json.dumps(event)}")
    
    try:
        if 'source' in event and event['source'] == 'eventbridge-scheduler':
            return handle_eventbridge_event(event, context)
        elif 'Records' in event:
            return handle_sqs_event(event, context)
        else:
            return handle_direct_invocation(event, context)
            
    except Exception as e:
        logger.error(f"Error procesando evento: {str(e)}")
        return {
            'statusCode': 500,
            'body': json.dumps({
                'error': str(e),
                'success': False
            })
        }

def handle_eventbridge_event(event, context):
    logger.info("📅 Evento de EventBridge detectado - Ejecución automática")
    
    message_data = event.get('message', {})
    to_email = message_data.get('to', 'heathertaveras2700@gmail.com')
    subject = message_data.get('subject', 'Correo Automático')
    body = message_data.get('body', 'Correo enviado automáticamente')
    
    timestamp = datetime.utcnow().isoformat()
    body = body.replace('${timestamp}', timestamp)
    
    logger.info(f"🤖 CORREO AUTOMÁTICO")
    logger.info(f"📧 Para: {to_email}")
    logger.info(f"📝 Asunto: {subject}")
    logger.info(f"⏰ Timestamp: {timestamp}")
    
    # ENVIAR EMAIL REAL
    result = send_real_email(to_email, subject, body)
    
    return {
        'statusCode': 200,
        'body': json.dumps({
            'message': 'Email enviado automáticamente por EventBridge',
            'to': to_email,
            'subject': subject,
            'timestamp': timestamp,
            'source': 'eventbridge',
            'ses_message_id': result.get('MessageId'),
            'success': True
        })
    }

def handle_sqs_event(event, context):
    logger.info("📬 Evento de SQS detectado")
    
    for record in event.get('Records', []):
        sqs_body = record['body']
        message_id = record['messageId']
        
        logger.info(f"📦 Procesando mensaje SQS ID: {message_id}")
        
        try:
            sns_message = json.loads(sqs_body)
            
            if 'Message' in sns_message:
                message_content = sns_message['Message']
                cleaned_message = clean_json_string(message_content)
                
                try:
                    email_data = json.loads(cleaned_message)
                except json.JSONDecodeError:
                    logger.warning("⚠️ Falló parsing JSON")
                    email_data = extract_email_data_manually(message_content)
            else:
                email_data = sns_message
            
            to_email = email_data.get('to', '')
            subject = email_data.get('subject', '')
            body = email_data.get('body', '')
            
            if not to_email or not subject:
                message_attrs = sns_message.get('MessageAttributes', {})
                if not to_email and 'to' in message_attrs:
                    to_email = message_attrs['to'].get('Value', '')
                if not subject and 'subject' in message_attrs:
                    subject = message_attrs['subject'].get('Value', '')
            
            if not to_email:
                to_email = "heathertaveras2700@gmail.com"
            
            if not subject:
                subject = "Correo desde BFF"
            
            if not body:
                body = "Correo enviado desde la aplicación"
            
            body = body.replace('\n', ' ').replace('\r', ' ').strip()
            
            logger.info("📧 ENVIANDO CORREO REAL")
            logger.info(f"➡️ Para: {to_email}")
            logger.info(f"📄 Asunto: {subject}")
            
            # ENVIAR EMAIL REAL
            result = send_real_email(to_email, subject, body)
            
            logger.info(f"✅ Email enviado - SES MessageId: {result.get('MessageId')}")
            
        except Exception as e:
            logger.error(f"❌ Error: {str(e)}")
            continue
            
    return {
        'statusCode': 200,
        'body': json.dumps({
            'message': 'Emails enviados',
            'processed_count': len(event.get('Records', [])),
            'success': True
        })
    }

def handle_direct_invocation(event, context):
    logger.info("🔧 Invocación directa")
    
    return {
        'statusCode': 200,
        'body': json.dumps({
            'message': 'Lambda funcionando',
            'success': True
        })
    }

def send_real_email(to_email, subject, body):
    """
    Envía email REAL usando Amazon SES
    """
    try:
        response = ses_client.send_email(
            Source='heathertaveras2700@gmail.com',  # Tu email verificado
            Destination={
                'ToAddresses': [to_email]
            },
            Message={
                'Subject': {
                    'Data': subject,
                    'Charset': 'UTF-8'
                },
                'Body': {
                    'Text': {
                        'Data': body,
                        'Charset': 'UTF-8'
                    },
                    'Html': {
                        'Data': f"""
                        <html>
                        <body>
                            <h2>📧 {subject}</h2>
                            <p>{body}</p>
                            <hr>
                            <p style="color: #666; font-size: 12px;">
                                Enviado automáticamente por AWS Lambda + EventBridge
                            </p>
                        </body>
                        </html>
                        """,
                        'Charset': 'UTF-8'
                    }
                }
            }
        )
        
        logger.info(f"✅ Email enviado exitosamente - SES MessageId: {response['MessageId']}")
        return response
        
    except Exception as e:
        logger.error(f"❌ Error enviando email con SES: {str(e)}")
        raise

def clean_json_string(json_string):
    if not isinstance(json_string, str):
        return json_string
        
    cleaned = json_string
    cleaned = cleaned.replace('\\n', ' ').replace('\\r', ' ').replace('\\t', ' ')
    cleaned = ''.join(char for char in cleaned if ord(char) >= 32 or char in [' ', '\n', '\t'])
    
    return cleaned

def extract_email_data_manually(message_string):
    data = {}
    try:
        import re
        
        to_match = re.search(r'"to"\s*:\s*"([^"]*)"', message_string)
        if to_match:
            data['to'] = to_match.group(1)
        
        subject_match = re.search(r'"subject"\s*:\s*"([^"]*)"', message_string)
        if subject_match:
            data['subject'] = subject_match.group(1)
        
        body_match = re.search(r'"body"\s*:\s*"([^"]*)"', message_string)
        if body_match:
            data['body'] = body_match.group(1)
            
    except Exception as e:
        logger.error(f"❌ Error en extracción: {e}")
    
    return data