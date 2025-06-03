# Ambiente Virtual (venv)

## Criando o Ambiente Virtual

### Windows
```bash
# Criar o ambiente virtual
python -m venv venv

# Ativar o ambiente virtual
venv\Scripts\activate

# Desativar o ambiente virtual
deactivate
```

### Linux/Mac
```bash
# Criar o ambiente virtual
python3 -m venv venv

# Ativar o ambiente virtual
source venv/bin/activate

# Desativar o ambiente virtual
deactivate
```

## Verificando a Ativação

Após ativar o ambiente virtual, você verá o prefixo `(venv)` no início do seu prompt de comando:

```bash
(venv) C:\Users\seu_usuario\trabalhe-conosco>
```

## Dependências do Projeto

### Dependências Principais
- FastAPI: Framework web
- SQLAlchemy: ORM
- Pydantic: Validação de dados
- PostgreSQL: Banco de dados
- Redis: Cache
- JWT: Autenticação
- pytest: Testes

### Dependências de Desenvolvimento
- black: Formatação de código
- isort: Organização de imports
- flake8: Linting
- mypy: Verificação de tipos

### Dependências de Segurança
- python-jose[cryptography]: JWT
- passlib[bcrypt]: Hash de senhas
- python-multipart: Form data
- email-validator: Validação de email

## Instalando Dependências

Com o ambiente virtual ativado, instale as dependências do projeto:

```bash
# Atualizar pip
python -m pip install --upgrade pip

# Instalar dependências
pip install -r requirements.txt

# Instalar dependências de desenvolvimento (opcional)
pip install -r requirements-dev.txt
```

## Verificando Instalações

```bash
# Listar pacotes instalados
pip list

# Verificar versão do Python
python --version

# Verificar versão do pip
pip --version
```

## Gerenciando Dependências

### Adicionando Novas Dependências
```bash
# Instalar um novo pacote
pip install nome_do_pacote

# Salvar a nova dependência no requirements.txt
pip freeze > requirements.txt
```

### Atualizando Dependências
```bash
# Atualizar um pacote específico
pip install --upgrade nome_do_pacote

# Atualizar todos os pacotes
pip install --upgrade -r requirements.txt
```

## Solução de Problemas

### Ambiente Virtual não Ativa
Se você não vê o prefixo `(venv)` no prompt:
1. Verifique se está no diretório correto
2. Tente ativar novamente usando o comando apropriado para seu sistema operacional
3. Verifique se o diretório `venv` existe

### Erro de Permissão
Se encontrar erros de permissão:
1. No Windows, execute o PowerShell como administrador
2. No Linux/Mac, use `sudo` se necessário

### Dependências não Encontradas
Se as dependências não forem encontradas:
1. Verifique se o ambiente virtual está ativado
2. Tente reinstalar as dependências:
```bash
pip install -r requirements.txt --force-reinstall
```

### Erro de Conexão com Redis
Se encontrar erros de conexão com Redis:
1. Verifique se o Redis está instalado e rodando
2. Verifique as configurações de conexão
3. A aplicação continuará funcionando sem cache

### Erro de Conexão com PostgreSQL
Se encontrar erros de conexão com PostgreSQL:
1. Verifique se o PostgreSQL está instalado e rodando
2. Verifique as credenciais no arquivo de configuração
3. Verifique se o banco de dados existe

## Boas Práticas

1. **Sempre Ative o Ambiente Virtual**
   - Antes de trabalhar no projeto
   - Antes de instalar novas dependências
   - Antes de executar o projeto

2. **Mantenha o requirements.txt Atualizado**
   - Após instalar novas dependências
   - Após atualizar pacotes existentes

3. **Não Comite o Diretório venv**
   - Adicione `venv/` ao `.gitignore`
   - Compartilhe apenas o `requirements.txt`

4. **Use Versões Específicas**
   - Especifique versões no `requirements.txt`
   - Evite usar `*` para versões

## Comandos Úteis

```bash
# Criar novo ambiente virtual
python -m venv venv

# Ativar ambiente virtual
# Windows:
venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

# Desativar ambiente virtual
deactivate

# Instalar dependências
pip install -r requirements.txt

# Listar pacotes instalados
pip list

# Gerar requirements.txt
pip freeze > requirements.txt

# Verificar pacotes desatualizados
pip list --outdated

# Atualizar pip
python -m pip install --upgrade pip
``` 