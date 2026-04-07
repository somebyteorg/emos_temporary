declare namespace NodeJS {
  interface ProcessEnv {
    APP_NAME: string

    SERVER_HOST: string
    SERVER_PORT: number

    STORE_PATH: string
    STORE_URL: string
  }
}
