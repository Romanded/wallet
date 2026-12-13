# Decisions

Why this project is built the way it is, in the owner's own words. Each
`<!-- OWNER: ... -->` block is for you to replace with your answer.


## Money type

Chosen: `amount` это Decimal потому что у Float в JS есть проблемы с округлением.
При выполнении математических операций над дробями, результат получается не точным и расхождения могут накопиться, а Decimal Prisma отдаёт как строку.
Для операций в Prisma есть специальный класс Prisma.Decimal, который гарантирует что точность не потеряется, если придётся производить операции в JS.
Все операции над числами я стараюсь делать внутри бд


## Primary keys and seed data

При первой вставке после заполнения начальными данными PostgreSQL пытается создать запись с ключом 1, но такая запись уже есть и возникает ошибка.
Я решил это добавив seed.ts, который выполняет sql запрос, который смотрит самый большой id и устанавливает следующее значение последовательности на 1 больше него


## Balance and available

При расчёте баланса учитваются только транзакции со статусом COMPLETED.
При расчёте доступного баланса учитываются транзакции со статусом COMPLETED и отправленные с текущего аккаунта транзакции со статусом HELD
```js
`
  SELECT
    a.id,
    ROUND(
      COALESCE(SUM(CASE WHEN t.account_to = a.id   AND t.status = 'COMPLETED' THEN t.amount::numeric END), 0)
      - COALESCE(SUM(CASE WHEN t.account_from = a.id AND t.status = 'COMPLETED' THEN t.amount::numeric END), 0)
    , 2) AS balance,
    ROUND(
      COALESCE(SUM(CASE WHEN t.account_to = a.id   AND t.status = 'COMPLETED' THEN t.amount::numeric END), 0)
      - COALESCE(SUM(CASE WHEN t.account_from = a.id AND t.status = 'COMPLETED' THEN t.amount::numeric END), 0)
      - COALESCE(SUM(CASE WHEN t.account_from = a.id AND t.status = 'HELD'      THEN t.amount::numeric END), 0)
    , 2) AS available
  FROM "accounts" a
  LEFT JOIN "transactions" t
    ON t.account_from = a.id OR t.account_to = a.id
  WHERE a.id IN (${Prisma.join(accountIds)})
  GROUP BY a.id
`
```


## Monthly stats

По часовым поясам месяцы не разбиваются (Для этого можно было добавить поле timezone, но это зависит от того нужна ли нам статистика в временой зоне пользователя или нужна статистика в нашей зоне)
Переводы между своими счетами не считаются доходами и расходами. Возвраты и чарджбеки считаются
Счета в разных валютах я привожу к USD по захардкоженному курсу, чтобы не дёргать API


## Mutations and concurrency

Синхронизация происходит на уровне БД, а она одна, так что транзакции выстраиваются в очередь
Благодаря $transaction(..., { isolationLevel: Serializable }) бд отслеживает пересечения чтения записей и одну транзакцию откидывает с ошибкой


## Nested data in GraphQL

Пользователь получается по имени -> Достаются все аккаунты пользователя -> Достаются транзакции по аккаунтам / По аккаунтам вычисляется статистика по месяцам


## Database initialization

Миграции выполняются до запуска приложения. Я вынес миграции в отдельный сервис в docker-compose.yml, чтобы они выполнялись один раз и на них не влияло кол-во реплик приложения

```yaml
  migrate:
    build: .
    command: sh -c "npx prisma migrate deploy && npx prisma db seed"
    environment:
      DATABASE_URL: postgresql://postgres:postgres@db:5432/postgres
    depends_on:
      db:
        condition: service_healthy
    restart: "no"
```


## Dockerfile

Файлы не попадающие в финальный образ описаны в .dockerignore
```.dockerignore
node_modules
dist
.git
.env
/src/generated
.claude
```
node_modules не попадает потому что в разных ОС могут отличаться файлы пакетов и потому что при запуске контейнера выполняется npm install
dist не попадает потому что при запуске контейнера приложение билдится и само создаёт dist
.git нужен только для разработки
.env не попадает потому что он для локальной разработки (на сервере свой .env)
generated не попадает потому что на сервере происходит миграция
.claude нужен только для локальной разработки


## Template conventions

Я не трогал .claude/skills, потому что не пользовался ИИ


## What I delegated

Всё написал сам. Проверил результат ручными тестами
