import axios from 'axios';

// 创建axios实例
const api = axios.create({
  baseURL: 'http://localhost:8080',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 请求拦截器
api.interceptors.request.use(
  (config) => {
    // 在发送请求之前做些什么
    return config;
  },
  (error) => {
    // 对请求错误做些什么
    return Promise.reject(error);
  }
);

// 响应拦截器
api.interceptors.response.use(
  (response) => {
    // 对响应数据做点什么
    return response.data;
  },
  (error) => {
    // 对响应错误做点什么
    console.error('API请求错误:', error);
    return Promise.reject(error);
  }
);

// AI问答相关API
export const aiApi = {
  // 发送问题
  askQuestion: (question: string, model?: string) => {
    const payload: any = { question };
    if (model) {
      payload.model = model;
    }
    return api.post('/api/ai/ask', payload);
  },
  
  // 流式发送问题
  askQuestionStream: (question: string, onMessage: (message: string) => void, onComplete: (fromCache: boolean, model?: string) => void, model?: string) => {
    return new Promise<void>((resolve, reject) => {
      const payload: any = { question };
      if (model) {
        payload.model = model;
      }
      
      // 首先发送POST请求启动流式响应
      fetch('http://localhost:8080/api/ai/ask-stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })
      .then(response => {
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const reader = response.body?.getReader();
        const decoder = new TextDecoder();
        
        if (!reader) {
          throw new Error('无法获取响应流');
        }
        
        let buffer = '';
        let currentEventType = '';
        let currentData = '';
        
        const processStream = () => {
          reader.read().then(({ done, value }) => {
            if (done) {
              onComplete(false);
              resolve();
              return;
            }
            
            const chunk = decoder.decode(value, { stream: true });
            buffer += chunk;
            const lines = buffer.split('\n');
            buffer = lines.pop() || ''; // 保留最后一个不完整的行
            
            for (const line of lines) {
              if (line.trim()) {
                try {
                  // 处理SSE格式，每行前面可能有"data:"前缀
                  let actualLine = line;
                  if (line.startsWith('data:')) {
                    actualLine = line.substring(5).trim();
                  }
                  
                  // 处理标准SSE格式
                  if (actualLine.startsWith('event: ')) {
                    currentEventType = actualLine.substring(7).trim();
                  } else if (actualLine.startsWith('data: ')) {
                    currentData = actualLine.substring(6).trim();
                    
                    if (currentEventType === 'message') {
                      onMessage(currentData);
                    } else if (currentEventType === 'metadata') {
                      const parsed = JSON.parse(currentData);
                      onComplete(parsed.fromCache, parsed.model);
                      resolve();
                      return;
                    }
                    
                    // 重置事件类型和数据
                    currentEventType = '';
                    currentData = '';
                  }
                } catch (e) {
                  console.error('解析流数据错误:', e);
                }
              }
            }
            
            processStream();
          }).catch(error => {
            console.error('读取流错误:', error);
            reject(error);
          });
        };
        
        processStream();
      })
      .catch(error => {
        console.error('流式请求错误:', error);
        reject(error);
      });
    });
  },
  
  // 获取可用模型列表
  getAvailableModels: () => {
    return api.get('/api/ai/models');
  },
  
  // 清除缓存
  clearCache: () => {
    return api.post('/api/ai/clear-cache');
  }
};

// 文档管理相关API
export const documentApi = {
  // 获取所有文档
  getAllDocuments: () => {
    return api.get('/api/documents');
  },
  
  // 添加文档
  addDocument: (document: { title: string; content: string }) => {
    return api.post('/api/documents', document);
  },
  
  // 更新文档
  updateDocument: (id: number, document: { title: string; content: string }) => {
    return api.put(`/api/documents/${id}`, document);
  },
  
  // 删除文档
  deleteDocument: (id: number) => {
    return api.delete(`/api/documents/${id}`);
  }
};

export default api;