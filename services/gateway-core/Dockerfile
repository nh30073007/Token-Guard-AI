FROM python:3.11-slim
WORKDIR /app

RUN pip install uv
COPY packages/aegis-common /app/packages/aegis-common
COPY services/gateway-core/pyproject.toml ./pyproject.toml
COPY services/gateway-core/src/ ./src/

RUN uv pip install --system -e .
RUN cd /app/packages/aegis-common && uv pip install --system -e .

EXPOSE 8000
CMD ["uvicorn", "src.main:app", "--host", "0.0.0.0", "--port", "8000"]