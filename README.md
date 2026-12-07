# Caderno Digital

Na granja da minha mãe, o fiado era anotado em um caderno e o saldo precisava ser somado à mão. Fiz este projeto para guardar essas informações e acompanhar, para cada cliente, o que pegou, o que pagou e quanto ainda falta pagar.

<img width="1920" height="953" alt="{1C779C86-F41B-4CF0-8C83-88D01725717A}" src="https://github.com/user-attachments/assets/c49f5fec-f689-4ae8-b8a8-9df8feca7482" />
<img width="850" height="806" alt="image" src="https://github.com/user-attachments/assets/b17b7c55-3586-4015-9280-ef232cd936db" />
<img width="1920" height="886" alt="{2B363CAF-5637-43B7-8DBD-71DA2435C396}" src="https://github.com/user-attachments/assets/10b93261-d4fa-49a9-ab05-fbaad1286426" />



## Funcionalidades

- Cadastro de clientes e consulta dos seus dados e saldo.
- Registro do que cada cliente levou e dos pagamentos recebidos.
- O saldo é calculado automaticamente. O sistema recusa pagamento maior que a dívida.
- Login com JWT. O cadastro de usuários é feito pela rota pública `POST /users`.
- As rotas da aplicação são protegidas com Spring Security, e as senhas são guardadas com BCrypt.
- A interface em HTML, CSS e JavaScript é servida pela própria aplicação.

## Tecnologias

Java 17 · Spring Boot · Spring Data JPA (Hibernate) · Bean Validation · Spring Security · PostgreSQL · Docker Compose · Maven · JUnit 5

## Como executar

1. Clone o repositório e entre na pasta do projeto.
2. Crie seu arquivo `.env` a partir do exemplo:

   **Windows PowerShell**
   ```powershell
   Copy-Item .env.example .env
   ```

   **Linux ou macOS**
   ```sh
   cp .env.example .env
   ```

3. Abra o `.env` e troque o valor de exemplo por uma senha que você escolher para o banco local:
   ```env
   DB_PASSWORD=troque_por_uma_senha_local
   ```
   Isso é feito por cada pessoa que configurar o projeto. O `.env` contém a senha da sua máquina; mantenha-o local e não o envie ao GitHub.
4. Inicie a aplicação e o banco:
   ```sh
   docker compose up --build
   ```
5. Acesse [http://localhost:8080](http://localhost:8080).

Para parar os containers, use `docker compose down`. Os dados do banco permanecem no volume.

## Endpoints

Depois de fazer login, envie o token JWT no cabeçalho `Authorization: Bearer <token>` para acessar as rotas protegidas.

| Método | Caminho | Descrição | Acesso |
|---|---|---|---|
| `POST` | `/auth/login` | Autentica e obtém o JWT | Público |
| `POST` | `/users` | Cadastra usuário | Público |
| `GET` | `/clients` | Lista clientes e saldos | Protegido |
| `GET` | `/clients/owing` | Lista clientes com saldo devedor | Protegido |
| `GET` | `/clients/{id}` | Consulta cliente e histórico | Protegido |
| `POST` | `/clients` | Cadastra cliente | Protegido |
| `POST` | `/clients/{id}/charges` | Registra cobrança | Protegido |
| `POST` | `/clients/{id}/payments` | Registra pagamento | Protegido |

## Decisões técnicas

O saldo vem da diferença entre cobranças e pagamentos registrados. Bean Validation ajuda a validar os dados recebidos, e um tratamento global cuida dos erros da API.

## Testes

```sh
./mvnw test
```

No Windows PowerShell:
```powershell
.\mvnw.cmd test
```

## Autor

O front-end foi desenvolvido com assistência de AI.

Matheus Sousa Soares · [LinkedIn]([(https://linkedin.com/in/matheus-sousa-soares-4a240a403)])
