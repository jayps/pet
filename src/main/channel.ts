/** An async queue: push values in from callbacks, read them out with `for await`. */
export function channel<T>() {
  const buffer: T[] = []
  let wake: (() => void) | undefined
  let closed = false
  return {
    push(value: T) {
      buffer.push(value)
      wake?.()
    },
    close() {
      closed = true
      wake?.()
    },
    async *[Symbol.asyncIterator](): AsyncGenerator<T, void> {
      for (;;) {
        if (buffer.length) yield buffer.shift()!
        else if (closed) return
        else await new Promise<void>(r => (wake = r))
      }
    },
  }
}
