import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

const files = new Map([['/', ['index.html','text/html']], ['/map.md', ['需求树.md','text/markdown']]])
createServer(async (req,res) => {
  const file = files.get(req.url)
  if (!file || !['GET','HEAD'].includes(req.method) || req.headers.host !== '127.0.0.1:8916') {
    res.writeHead(404).end(); return
  }
  try {
    const data = await readFile(new URL(file[0], import.meta.url))
    const tag = '"'+createHash('sha256').update(data).digest('hex')+'"'
    res.setHeader('Cache-Control','no-cache')
    res.setHeader('ETag',tag)
    res.setHeader('Content-Type',file[1]+'; charset=utf-8')
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'")
    if(req.headers['if-none-match']===tag) res.writeHead(304).end()
    else res.end(data)
  } catch { res.writeHead(503).end() }
}).listen(8916,'127.0.0.1',()=>console.log('需求讨论面板 http://127.0.0.1:8916/'))
