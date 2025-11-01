#!/bin/bash
# Script para construir y subir imagen Docker del BFF

AWS_ACCOUNT_ID="107456218007"
AWS_REGION="us-east-1"
ECR_REPO_NAME="bff-repo"

echo "🔨 Construyendo BFF..."
mvn clean package -DskipTests

echo "Construyendo imagen Docker..."
docker build -t bff:latest .

echo "Autenticando con ECR..."
aws ecr get-login-password --region $AWS_REGION | docker login --username AWS --password-stdin $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com

echo "Creando repositorio ECR (si no existe)..."
aws ecr create-repository --repository-name $ECR_REPO_NAME --region $AWS_REGION || true

echo "Taggeando imagen..."
docker tag bff:latest $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/$ECR_REPO_NAME:latest

echo "Subiendo imagen a ECR..."
docker push $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/$ECR_REPO_NAME:latest

echo "Imagen subida exitosamente!"
echo "URI de la imagen: $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/$ECR_REPO_NAME:latest"