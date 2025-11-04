const http = require('http');

// 获取所有文档
function getDocuments() {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 8080,
      path: '/api/documents?size=100', // 增大页面大小以获取所有文档
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve(jsonData.content);
        } catch (error) {
          reject(error);
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.end();
  });
}

// 获取所有分类
function getCategories() {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 8080,
      path: '/api/categories',
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve(jsonData);
        } catch (error) {
          reject(error);
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.end();
  });
}

// 获取所有标签
function getTags() {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 8080,
      path: '/api/tags',
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve(jsonData);
        } catch (error) {
          reject(error);
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.end();
  });
}

// 为文档设置分类和标签
function setDocumentCategoriesAndTags(documentId, categoryIds, tagIds) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({
      documentId: documentId,
      categoryIds: categoryIds,
      tagIds: tagIds
    });

    const options = {
      hostname: 'localhost',
      port: 8080,
      path: `/api/documents/${documentId}/categories-tags`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        if (res.statusCode === 200) {
          resolve(`成功为文档 ${documentId} 设置分类和标签`);
        } else {
          reject(`设置文档 ${documentId} 的分类和标签失败，状态码: ${res.statusCode}`);
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.write(data);
    req.end();
  });
}

// 主函数
async function main() {
  try {
    // 获取所有文档、分类和标签
    const documents = await getDocuments();
    const categories = await getCategories();
    const tags = await getTags();

    console.log(`找到 ${documents.length} 个文档`);
    console.log(`找到 ${categories.length} 个分类`);
    console.log(`找到 ${tags.length} 个标签`);

    // 为每个文档随机分配分类和标签
    for (const document of documents) {
      // 随机选择1-2个分类
      const numCategories = Math.floor(Math.random() * 2) + 1;
      const selectedCategories = [];
      for (let i = 0; i < numCategories; i++) {
        const randomIndex = Math.floor(Math.random() * categories.length);
        const categoryId = categories[randomIndex].id;
        if (!selectedCategories.includes(categoryId)) {
          selectedCategories.push(categoryId);
        }
      }

      // 随机选择1-3个标签
      const numTags = Math.floor(Math.random() * 3) + 1;
      const selectedTags = [];
      for (let i = 0; i < numTags; i++) {
        const randomIndex = Math.floor(Math.random() * tags.length);
        const tagId = tags[randomIndex].id;
        if (!selectedTags.includes(tagId)) {
          selectedTags.push(tagId);
        }
      }

      // 设置文档的分类和标签
      const result = await setDocumentCategoriesAndTags(
        document.id,
        selectedCategories,
        selectedTags
      );
      console.log(result);
    }

    console.log('所有文档的分类和标签设置完成！');
  } catch (error) {
    console.error('发生错误:', error);
  }
}

main();