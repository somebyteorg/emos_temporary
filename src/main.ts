'use strict'

import 'dotenv/config'
import Hapi from '@hapi/hapi'
import Inert from '@hapi/inert'
import dayjs from 'dayjs'
import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
import { promisify } from 'util'
const pipeline = promisify(require('stream').pipeline)

const init = async () => {
  const server = Hapi.server({
    host: process.env.SERVER_HOST,
    port: process.env.SERVER_PORT,
    routes: {
      cors: true,
      files: {
        relativeTo: process.env.STORE_PATH,
      },
    },
  })

  await server.register(Inert)

  server.route({
    method: 'get',
    path: '/files/{param*}',
    handler: {
      directory: {
        path: '.',
        redirectToSlash: true,
        listing: false,
      },
    },
  })

  server.route({
    method: 'post',
    path: '/upload',
    options: {
      payload: {
        output: 'stream',
        multipart: true,
        parse: true,
        maxBytes: 80 * 1024 * 1024,
      },
    },
    handler: async (request, h) => {
      let payload: any = request.payload,
        emos_id = payload.emos_id,
        file = payload.file,
        file_name = file?.hapi.filename

      if (!emos_id) {
        return h.response('error emos id').code(400)
      }

      if (!file || !file_name) {
        return h.response('error file').code(400)
      }

      let base_path = process.env.STORE_PATH,
        file_path = `${dayjs().format('YY/MM/DD')}/${emos_id}`,
        store_name = `${crypto.randomBytes(8).toString('hex')}.${file_name.split('.').at(-1)}`,
        store_path = path.join(base_path, file_path)

      if (!fs.existsSync(store_path)) {
        fs.mkdirSync(store_path, { recursive: true })
      }

      try {
        let file_stream = fs.createWriteStream(path.join(store_path, store_name))
        await pipeline(file, file_stream)
        let url = `${process.env.STORE_URL}/files/${path.join(file_path, store_name)}`
        return h
          .response({
            url,
          })
          .code(200)
      } catch (err) {
        console.error(err)
        return h.response('upload error').code(500)
      }
    },
  })

  await server.start()
  console.log('server running on %s', server.info.uri)
}

process.on('unhandledRejection', (err) => {
  console.log(err)
  process.exit(1)
})

init()
