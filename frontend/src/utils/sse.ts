import { fetchEventSource, type EventSourceMessage } from '@microsoft/fetch-event-source'
import { getAccessToken } from './auth'

export interface SseOptions {
  signal?: AbortSignal
  /** 每个命名事件回调：event 为事件名（meta/stage/token/sources/result/done/error），data 为解析后的 JSON */
  onEvent: (event: string, data: any) => void
  /** 服务端正常关闭回调 */
  onDone?: () => void
  /** 连接失败/中断回调（已排除主动 abort） */
  onError?: (err: any) => void
}

/**
 * SSE 封装（见《03-接口文档》第 4 部分事件协议）。
 * 注意：@microsoft/fetch-event-source 的 onmessage 对命名事件也触发，用 msg.event 区分。
 * 我们不做自动重连（生成类接口幂等由 requestId 保证），由调用方决定是否重试。
 */
export function openSse(url: string, opts: SseOptions): Promise<void> {
  const controller = new AbortController()
  const signal = opts.signal
  if (signal) {
    if (signal.aborted) return Promise.resolve()
    signal.addEventListener('abort', () => controller.abort(), { once: true })
  }

  return fetchEventSource(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${getAccessToken() ?? ''}`,
    },
    signal: controller.signal,
    openWhenHidden: true,
    async onopen(res) {
      if (!res.ok) {
        throw new Error(`SSE 连接失败：HTTP ${res.status}`)
      }
    },
    onmessage(msg: EventSourceMessage) {
      const ev = msg.event || 'message'
      let data: any = msg.data
      try {
        data = JSON.parse(msg.data)
      } catch {
        /* 非 JSON 数据原样透传 */
      }
      opts.onEvent(ev, data)
    },
    onclose() {
      opts.onDone?.()
    },
    onerror(err) {
      if (controller.signal.aborted) return
      opts.onError?.(err)
      throw err // 终止重连
    },
  })
}
