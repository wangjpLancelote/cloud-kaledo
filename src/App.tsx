import { useEffect, useState, useRef } from "react";

type StorageData = Record<string, string>;

function App() {
  const [storage, setStorage] = useState<StorageData>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState<string>("");
  const currentOriginRef = useRef<string | null>(null);

  const copyToClipboard = async (e: React.MouseEvent, text: string, key: string) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  const handleUpdateClick = async (e: React.MouseEvent, key: string, currentValue: string) => {
    e.stopPropagation();
    e.preventDefault();
    // 如果正在编辑这个key，则保存
    if (editingKey === key) {
      // 只有当值改变时才保存
      if (editingValue !== (currentValue || "")) {
        await updateStorage(key, editingValue);
      } else {
        // 值没改变，直接退出编辑模式
        setEditingKey(null);
        setEditingValue("");
      }
    } else {
      // 如果正在编辑其他行，先退出编辑模式
      if (editingKey !== null) {
        setEditingKey(null);
        setEditingValue("");
      }
      // 进入编辑模式，清除复制状态
      if (copiedKey === key) {
        setCopiedKey(null);
      }
      setEditingKey(key);
      setEditingValue(currentValue || "");
    }
  };

  const updateStorage = async (key: string, newValue: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (typeof chrome !== "undefined" && chrome.tabs) {
        try {
          chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
            if (!tab || !tab.id) {
              reject(new Error("No active tab"));
              return;
            }

            if (chrome.scripting) {
              chrome.scripting.executeScript(
                {
                  target: { tabId: tab.id },
                  func: (k: string, v: string) => {
                    localStorage.setItem(k, v);
                  },
                  args: [key, newValue]
                },
                () => {
                  // 更新成功后刷新数据并退出编辑模式
                  setStorage(prev => ({ ...prev, [key]: newValue }));
                  setEditingKey(null);
                  setEditingValue("");
                  resolve();
                }
              );
            } else {
              reject(new Error("Scripting API not available"));
            }
          });
        } catch (err) {
          console.error("Failed to update storage:", err);
          reject(err);
        }
      } else {
        // 非扩展环境
        localStorage.setItem(key, newValue);
        setStorage(prev => ({ ...prev, [key]: newValue }));
        setEditingKey(null);
        setEditingValue("");
        resolve();
      }
    });
  };

  const fetchStorage = async () => {
    if (typeof chrome !== "undefined" && chrome.tabs) {
      try {
        // 获取当前活动标签页
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab || !tab.url) return;

        const currentOrigin = new URL(tab.url).origin;
        
        // 如果域名变化了，更新引用并刷新数据
        if (currentOriginRef.current !== currentOrigin) {
          currentOriginRef.current = currentOrigin;
        }

        // 使用 chrome.scripting 获取 localStorage
        if (chrome.scripting && tab.id) {
          chrome.scripting.executeScript(
            {
              target: { tabId: tab.id },
              func: () => {
                const data: Record<string, string> = {};
                for (let i = 0; i < localStorage.length; i++) {
                  const key = localStorage.key(i)!;
                  if (key && key.trim() !== '') {
                    data[key] = localStorage.getItem(key)!;
                  }
                }
                return data;
              }
            },
            (results) => {
              if (!results || !results[0]) return;
              setStorage(results[0].result as StorageData);
            }
          );
        }
      } catch (err) {
        console.error("Failed to fetch storage:", err);
      }
    } else {
      // 非扩展环境，直接读取当前页面的 localStorage
      const data: Record<string, string> = {};
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)!;
        if (key && key.trim() !== '') {
          data[key] = localStorage.getItem(key)!;
        }
      }
      setStorage(data);
    }
  };

  useEffect(() => {
    // 初始加载
    fetchStorage();

    // 监听标签页更新（URL 变化）
    const handleTabUpdate = (_tabId: number, changeInfo: { status?: string }, tab: chrome.tabs.Tab) => {
      if (changeInfo.status === 'complete' && tab.url) {
        try {
          const newOrigin = new URL(tab.url).origin;
          if (currentOriginRef.current !== null && currentOriginRef.current !== newOrigin) {
            // 域名变化了，刷新数据
            currentOriginRef.current = newOrigin;
            fetchStorage();
          } else if (currentOriginRef.current === null) {
            // 首次设置
            currentOriginRef.current = newOrigin;
          }
        } catch {
          // URL 解析失败，忽略
        }
      }
    };

    // 监听标签页激活（切换到不同标签页）
    const handleTabActivated = async (activeInfo: { tabId: number }) => {
      try {
        const tab = await chrome.tabs.get(activeInfo.tabId);
        if (tab.url) {
          const newOrigin = new URL(tab.url).origin;
          if (currentOriginRef.current !== null && currentOriginRef.current !== newOrigin) {
            // 域名变化了，刷新数据
            currentOriginRef.current = newOrigin;
            fetchStorage();
          } else if (currentOriginRef.current === null) {
            // 首次设置
            currentOriginRef.current = newOrigin;
          }
        }
      } catch (err) {
        console.error("Failed to handle tab activation:", err);
      }
    };

    if (typeof chrome !== "undefined" && chrome.tabs) {
      chrome.tabs.onUpdated.addListener(handleTabUpdate);
      chrome.tabs.onActivated.addListener(handleTabActivated);

      // 清理函数
      return () => {
        chrome.tabs.onUpdated.removeListener(handleTabUpdate);
        chrome.tabs.onActivated.removeListener(handleTabActivated);
      };
    }
  }, []);

  return (
    <div className="bg-gradient-to-b from-blue-400 via-blue-200 to-white p-4 min-h-[500px]">
      {/* 外部容器：刷新按钮 + 表格 */}
      <div className="flex flex-col bg-white/40 shadow-lg backdrop-blur-md border border-white/30 rounded-xl w-full min-h-[450px]">
        {/* 刷新按钮 */}
        <div className="flex justify-center items-center py-3 border-white/30 border-b">
          <button
            onClick={fetchStorage}
            className="flex flex-shrink-0 bg-white/70 hover:bg-white/90 shadow hover:shadow-md backdrop-blur-sm px-3 py-1 rounded-full text-gray-800 text-sm text-nowrap transition"
          >
            刷新
          </button>
        </div>

        {/* Apple 风格毛玻璃表格 */}
        <div className="flex-1 min-h-0 overflow-x-auto overflow-y-auto scroll-smooth">
        <table className="divide-y divide-white/30">
          <thead className="top-0 z-10 sticky">
            <tr className="bg-white/60 backdrop-blur-sm">
              <th className="px-4 py-3 border-white/30 border-b max-w-[180px] font-medium text-gray-800 text-sm text-left uppercase">
                Key
              </th>
              <th className="px-4 py-3 border-white/30 border-b max-w-[200px] font-medium text-gray-800 text-sm text-left uppercase">
                Value
              </th>
              <th className="px-4 py-3 border-white/30 border-b font-medium text-gray-800 text-sm text-left uppercase">
                操作
              </th>
            </tr>
          </thead>
          <tbody className="bg-white/20 divide-y divide-white/20">
            {Object.entries(storage)
              .sort(([keyA], [keyB]) => {
                // 置顶 member_token
                if (keyA === 'member_token') return -1;
                if (keyB === 'member_token') return 1;
                return 0;
              })
              .map(([key, value]) => (
              <tr
                key={key}
                className="hover:bg-white/30 transition-colors duration-150"
              >
                <td className="px-4 py-2 max-w-[180px] font-mono text-gray-800 break-words truncate" title={key}>{key}</td>
                <td className="px-4 py-2 max-w-[200px]">
                  {editingKey === key ? (
                    <input
                      type="text"
                      value={editingValue}
                      onChange={(e) => setEditingValue(e.target.value)}
                      className="bg-white/90 px-2 py-1 border border-white/50 rounded focus:outline-none focus:ring-2 focus:ring-purple-400/50 w-full font-mono text-gray-800"
                      autoFocus
                      placeholder="输入新值"
                    />
                  ) : (
                    <div className="flex items-center gap-2">
                      <div className="flex-1 min-w-0 font-mono text-gray-800 truncate" title={value || "(空)"}>
                        {value || "(空)"}
                      </div>
                    </div>
                  )}
                </td>
                <td className="px-4 py-2">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => handleUpdateClick(e, key, value)}
                      className={`flex-shrink-0 shadow hover:shadow-sm px-2 py-1 rounded font-semibold text-xs transition ${
                        editingKey === key
                          ? "bg-green-500/70 hover:bg-green-500/90 text-blue-500"
                          : "bg-blue-500/70 hover:bg-blue-500/90 text-blue-700"
                      }`}
                      title={editingKey === key ? "保存更新" : "编辑并更新"}
                    >
                      更新
                    </button>
                    <button
                      onClick={(e) => copyToClipboard(e, value, key)}
                      disabled={editingKey === key}
                      className={`flex-shrink-0 shadow hover:shadow-sm px-2 py-1 rounded text-gray-700 text-xs transition ${
                        editingKey === key
                          ? "bg-white/50 cursor-not-allowed opacity-50"
                          : "bg-white/70 hover:bg-white/90"
                      }`}
                      title={editingKey === key ? "编辑模式下不可复制" : "复制 Value"}
                    >
                      {copiedKey === key ? "已复制" : "复制"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {Object.keys(storage).length === 0 && (
              <tr>
                <td
                  colSpan={3}
                  className="py-4 text-gray-500 text-center"
                >
                  localStorage 为空
                </td>
              </tr>
            )}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}

export default App;
