# Caderno Digital — API de fiado para uma granja

API REST que substitui o caderno de papel onde o fiado dos clientes de uma granja era anotado. Para cada cliente, registra o que ele pegou, o que já pagou e quanto ainda deve.

![img.png](img.png)
![img_1.png](img_1.png)
![img_2.png](img_2.png)

## O problema

Na granja da minha mãe, onde trabalho vendendo frango e outros produtos, o fiado era anotado em papel: embaixo do nome do cliente, anotávamos o que ele pegou e quanto custou. Para saber o saldo de cada pessoa, era preciso somar tudo à mão.

Este projeto guarda esse caderno no computador. Se um cliente pega um frango de R$ 32,00 e depois uma linguiça de R$ 28,00, o sistema calcula que ele deve R$ 60,00. Quando paga R$ 20,00, o saldo passa a ser R$ 40,00.

## O que o sistema faz

- Cadastra clientes com nome, telefone e endereço. Só o nome é obrigatório.
- Anota o que cada cliente pegou, com descrição e valor.
- Registra os pagamentos recebidos.
- Calcula o saldo de cada cliente: total anotado menos total pago.
- Lista os clientes que têm saldo devedor.
- Recusa pagamentos maiores que o saldo.

## Tecnologias

- Java 17, Spring Boot, Spring Data JPA (Hibernate), Bean Validation e Spring Security com JWT
- PostgreSQL
- Docker e Docker Compose
- JUnit 5 e Maven
- Front-end em HTML, CSS e JavaScript, servido pela própria aplicação

## Como rodar com Docker

1. Clone o repositório e abra a pasta do projeto.
2. Copie o arquivo de exemplo para criar seu arquivo local de configuração:

   No Windows PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

   No Linux ou macOS:

   ```sh
   cp .env.example .env
   ```

3. Abra o `.env` e substitua o valor de exemplo por uma senha local para o banco. Gere também uma chave Base64 aleatória para o JWT:

   No Windows PowerShell:

   ```powershell
   $bytes = New-Object byte[] 32
   $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
   $rng.GetBytes($bytes)
   [Convert]::ToBase64String($bytes)
   ```

   No Linux ou macOS:

   ```sh
   openssl rand -base64 32
   ```

   Cole o resultado em `JWT_SECRET`. O valor de exemplo do `.env.example` serve apenas para desenvolvimento local.

   ```env
   DB_PASSWORD=troque_por_uma_senha_local
   JWT_SECRET=cole_a_chave_base64_gerada_aqui
   ```

   O `.env` contém uma configuração da sua máquina e não deve ser enviado ao Git.
4. Suba a aplicação e o banco:

   ```sh
   docker compose up --build
   ```

5. Acesse [http://localhost:8080](http://localhost:8080) e cadastre o primeiro cliente.

O banco começa vazio. Para parar os containers, use `docker compose down`; os dados permanecem no volume do banco. Para apagar os dados também, use `docker compose down -v`.

### Rodar sem Docker

É necessário ter um PostgreSQL em execução, com um banco chamado `granja_api`, usuário `postgres` e a senha configurada na variável de ambiente `DB_PASSWORD`.

No Windows PowerShell:

```powershell
$env:DB_PASSWORD = "sua_senha_local"
.\mvnw.cmd spring-boot:run
```

No Linux ou macOS:

```sh
export DB_PASSWORD="sua_senha_local"
./mvnw spring-boot:run
```

## Endpoints

Os exemplos usam JSON. As datas nas respostas são retornadas no formato ISO (`AAAA-MM-DD`).

| Método | Caminho | O que faz |
|---|---|---|
| `POST` | `/auth/login` | Autentica e devolve um JWT |
| `POST` | `/clients` | Cadastra um cliente |
| `GET` | `/clients` | Lista clientes com saldo |
| `GET` | `/clients/{id}` | Mostra os dados e o histórico de um cliente |
| `GET` | `/clients/owing` | Lista clientes com saldo maior que zero |
| `POST` | `/clients/{id}/charges` | Anota um valor no fiado do cliente |
| `POST` | `/clients/{id}/payments` | Registra um pagamento do cliente |
| `POST` | `/users` | Cadastra um usuário |
| `GET` | `/users` | Lista usuários sem devolver as senhas |
| `GET` | `/users/{id}` | Consulta um usuário sem devolver a senha |

### Cadastrar cliente

`POST /clients` — apenas o nome é obrigatório. Se não houver telefone, omita o campo ou envie `null`; quando informado, ele deve conter apenas números. O endereço é opcional.

```json
{
  "name": "João da Silva",
  "phone": "71999990000",
  "address": "Rua das Flores, 10"
}
```

Exemplo de resposta (`201 Created`):

```json
{
  "id": 1,
  "name": "João da Silva",
  "phone": "71999990000",
  "address": "Rua das Flores, 10",
  "balance": 0.00
}
```

### Entrar na aplicação

`POST /auth/login` recebe o e-mail e a senha de um usuário cadastrado:

```json
{
  "email": "usuario@exemplo.com",
  "password": "sua_senha"
}
```

A resposta contém `id`, `email`, `role` e `token`. Envie o token nas chamadas protegidas usando o cabeçalho `Authorization: Bearer <token>`.

### Anotar o que o cliente pegou

`POST /clients/1/charges`:

```json
{
  "description": "Frango",
  "amount": 32.00
}
```

### Registrar um pagamento

`POST /clients/1/payments`:

```json
{
  "amount": 20.00
}
```

### Consultar um cliente

`GET /clients/1` retorna os dados do cliente, o saldo e os históricos de fiado e pagamentos. Exemplo depois de duas anotações (R$ 32,00 e R$ 28,00) e um pagamento (R$ 20,00):

```json
{
  "id": 1,
  "name": "João da Silva",
  "phone": "71999990000",
  "address": "Rua das Flores, 10",
  "balance": 40.00,
  "charges": [
    {
      "id": 1,
      "description": "Frango",
      "amount": 32.00,
      "date": "2026-11-30"
    },
    {
      "id": 2,
      "description": "Linguiça",
      "amount": 28.00,
      "date": "2026-11-30"
    }
  ],
  "payments": [
    {
      "id": 1,
      "amount": 20.00,
      "paymentDate": "2026-11-30"
    }
  ]
}
```

Os IDs e as datas acima são apenas ilustrativos; a API os gera ao registrar cada movimentação.

### Usuários

`POST /users` recebe `email`, `password` e `role`. O papel atualmente aceito é `SELLER`. A resposta inclui o ID, o e-mail e o papel, mas não devolve a senha. Esse endpoint é público para permitir o cadastro inicial; depois, as demais rotas exigem JWT.

```json
{
  "email": "usuario@exemplo.com",
  "password": "sua_senha",
  "role": "SELLER"
}
```

## Erros

| Situação | Resposta |
|---|---|
| Cliente não existe | `404` com `error` e `message` |
| Campo inválido (por exemplo, valor negativo) | `400` com um mapa de campo para mensagem |
| Pagamento maior que o saldo | `400` com `error` e `message` informando o saldo devedor |
| JSON malformado | `400` com `error` e `message` |
| Rota inexistente | `404` com `error` e `message` |

## Testes

Execute:

```sh
./mvnw test
```

No Windows:

```powershell
.\mvnw.cmd test
```

Os testes unitários de `ClientTest` cobrem a soma dos valores anotados, um pagamento parcial e a quitação total do saldo.

## Decisões de projeto

- **O modelo segue o caderno.** A primeira versão tinha produtos, estoque e vendas por peso, mas isso não correspondia ao uso diário da granja. O modelo atual — cliente, anotações e pagamentos — representa melhor como o fiado é registrado.
- **Valores monetários usam `BigDecimal`**, com duas casas decimais, para evitar erros de arredondamento comuns em `double`.
- **DTOs são usados na entrada e na saída.** Isso evita laços infinitos na serialização JSON e impede que dados internos, como a senha, sejam devolvidos pela API.
- **Os erros são tratados centralmente** com `@RestControllerAdvice`.
- **A senha do banco é configurada por variável de ambiente**, em vez de ficar no código.

## Limitações conhecidas

- **Não há login.** Rode o sistema apenas na máquina local ou em uma rede interna; não o exponha à internet.
- **As senhas dos usuários ainda ficam em texto puro no banco.** A proteção com hash deve ser implementada antes de usar esses usuários em autenticação.
- **Anotações e pagamentos não podem ser editados nem apagados.** Um valor incorreto precisa ser compensado com uma nova movimentação.
- **O front-end foi feito com auxílio de IA.** O backend, os testes e a configuração do Docker foram escritos por mim.

## Próximos passos

- Autenticação com Spring Security e JWT, com senhas protegidas por BCrypt
- Migrações de banco com Flyway
- Documentação da API com Swagger (OpenAPI)
- Testes dos serviços com Mockito e testes de integração

## Autor

Matheus Sousa — [LinkedIn](https://linkedin.com/in/matheus-sousa-soares-4a240a403)
