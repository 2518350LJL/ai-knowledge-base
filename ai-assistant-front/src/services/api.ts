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
  getAllDocuments: (params?: { page?: number; size?: number; sort?: string; direction?: string }) => {
    return api.get('/api/documents', { params });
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
  },
  
  // 上传并解析文件
  uploadAndParseFile: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    
    return api.post('/api/files/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  
  // 检查文件类型是否支持
  checkFileType: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    
    return api.post('/api/files/check-type', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  
  // 获取支持的文件类型
  getSupportedFileTypes: () => {
    return api.get('/api/documents/supported-types');
  },
  
  // 按标题搜索文档
  searchByTitle: (title: string) => {
    return api.get('/api/documents/search/title', { params: { title } });
  },
  
  // 按内容搜索文档
  searchByContent: (content: string) => {
    return api.get('/api/documents/search/content', { params: { content } });
  },
  
  // 获取文档当前版本号
  getCurrentVersion: (documentId: number) => {
    return api.get(`/api/documents/${documentId}/current-version`);
  },
  
  // 获取文档版本列表
  getDocumentVersions: (documentId: number) => {
    return api.get(`/api/documents/${documentId}/versions`);
  },
  
  // 创建文档新版本
  createDocumentVersion: (documentId: number, data: { changeSummary: string; createdBy: string }) => {
    return api.post(`/api/documents/${documentId}/versions`, null, { params: data });
  },
  
  // 恢复到指定版本
  revertToVersion: (documentId: number, versionNumber: number, data: { createdBy: string }) => {
    return api.post(`/api/documents/${documentId}/versions/${versionNumber}/revert`, null, { params: data });
  },
  
  // 比较两个版本
  compareVersions: (documentId: number, versionNumber1: number, versionNumber2: number) => {
    return api.get(`/api/documents/${documentId}/versions/compare`, {
      params: { versionNumber1, versionNumber2 }
    });
  },

  // 获取所有分类
  getAllCategories: () => {
    return api.get('/api/categories');
  },

  // 获取所有标签
  getAllTags: () => {
    return api.get('/api/tags');
  },

  // 创建文档并设置分类和标签
  createDocumentWithCategoriesAndTags: (data: { title: string; content: string; categoryIds?: number[]; tagIds?: number[] }) => {
    return api.post('/api/documents/with-categories-tags', data);
  },

  // 设置文档的分类和标签
  setDocumentCategoriesAndTags: (documentId: number, data: { categoryIds?: number[]; tagIds?: number[] }) => {
    return api.post(`/api/documents/${documentId}/categories-tags`, data);
  },

  // 获取文档的分类名称列表
  getDocumentCategoryNames: (documentId: number) => {
    return api.get(`/api/documents/${documentId}/category-names`);
  },

  // 获取文档的标签名称列表
  getDocumentTagNames: (documentId: number) => {
    return api.get(`/api/documents/${documentId}/tag-names`);
  },

  // 根据分类ID查找文档
  getDocumentsByCategories: (categoryIds: number[]) => {
    return api.get('/api/documents/categories', { params: { categoryIds: categoryIds.join(',') } });
  },

  // 根据标签ID查找文档
  getDocumentsByTags: (tagIds: number[]) => {
    return api.get('/api/documents/tags', { params: { tagIds: tagIds.join(',') } });
  },

  // 高级搜索：根据标题、内容、分类和标签进行搜索
  advancedSearch: (params: {
    keyword?: string;
    category?: string;
    tags?: string[];
    fileType?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    size?: number;
    sort?: string;
    direction?: string;
  }) => {
    const searchParams: any = {};
    if (params.keyword) {
      // 将关键词同时用于标题和内容搜索
      searchParams.title = params.keyword;
      searchParams.content = params.keyword;
    }
    // 注意：目前后端不支持按分类名称和标签名称搜索，需要先获取ID
    // 这里暂时不实现分类和标签的搜索，后续可以改进
    if (params.startDate) searchParams.startDate = params.startDate;
    if (params.endDate) searchParams.endDate = params.endDate;
    if (params.page !== undefined) searchParams.page = params.page;
    if (params.size !== undefined) searchParams.size = params.size;
    if (params.sort) searchParams.sort = params.sort;
    if (params.direction) searchParams.direction = params.direction;

    return api.get('/api/documents/advanced-search', { params: searchParams });
  }
};

export default api;