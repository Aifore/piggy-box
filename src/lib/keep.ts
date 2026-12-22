/** 把较大的东西（比如画）存在本机的 IndexedDB 里。存取失败都不影响玩。 */
function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('piggy-box', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('keep')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function run<T>(mode: IDBTransactionMode, act: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction('keep', mode)
      const request = act(transaction.objectStore('keep'))
      transaction.oncomplete = () => resolve(request.result)
      transaction.onabort = transaction.onerror = () => reject(transaction.error)
    })
  } finally {
    db.close()
  }
}

export async function keep(key: string, value: unknown) {
  try {
    await run('readwrite', (store) => store.put(value, key))
  } catch {
    // 空间不够或无痕模式
  }
}

export async function recall<T>(key: string): Promise<T | undefined> {
  try {
    return await run<T | undefined>('readonly', (store) => store.get(key))
  } catch {
    return undefined
  }
}
