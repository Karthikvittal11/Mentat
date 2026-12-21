FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN --mount=type=secret,id=ca if [ -f /run/secrets/ca ]; then export PIP_CERT=/run/secrets/ca; fi; pip install --no-cache-dir -r requirements.txt
COPY --chmod=644 main.py .
USER 10001
CMD ["sh","-c","exec uvicorn main:create_app --factory --host 0.0.0.0 --port ${PORT:-8000}"]
