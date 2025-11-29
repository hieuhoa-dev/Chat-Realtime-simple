# Chat Realtime Application Simple

![Slack Clone ](./images/img.png)

## Techs tack

- Frontend: Next.js 16
- Backend: Go
- Framework: Pusher

## How to run

> [!IMPORTANT]
> Config in file `.env`
> Go to https://pusher.com/ create account and get the keys
>
> ```env
> PUSHER_APP_ID=
> PUSHER_KEY=
> PUSHER_SECRET=
> PUSHER_CLUSTER=
> NEXT_PUBLIC_PUSHER_KEY=
> NEXT_PUBLIC_PUSHER_CLUSTER=

> ```

> [!NOTE]
> Run server
> if not go.mod run `go get <package-name>` to install dependencies
>
> ```bash
>   cd ./server
>   go run server.go
> ```
> Run web
> ```bash
>   cd ./web
>   npm install
>   npm run dev
> ```

### Or
> [!NOTE]
> Run all
>
> ```bash
>   docker-compose up --build
>   # check env variables
>   docker-compose exec web env | findstr NEXT_PUBLIC
> ```
