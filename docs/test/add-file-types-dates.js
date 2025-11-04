const http = require('http');

// 获取所有文档
function getDocuments() {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 8080,
            path: '/api/documents?size=100',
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
                    resolve(jsonData.content || jsonData);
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

// 更新文档
function updateDocument(documentId, updateData) {
    return new Promise((resolve, reject) => {
        const postData = JSON.stringify(updateData);

        const options = {
            hostname: 'localhost',
            port: 8080,
            path: `/api/documents/${documentId}`,
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(postData)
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
                    resolve(data); // 可能返回的是成功消息而不是JSON
                }
            });
        });

        req.on('error', (error) => {
            reject(error);
        });

        req.write(postData);
        req.end();
    });
}

// 文件类型列表
const fileTypes = ['PDF', 'DOCX', 'TXT', 'MD', 'HTML', 'PPT', 'XLSX'];

// 主函数
async function main() {
    try {
        console.log('获取所有文档...');
        const documents = await getDocuments();
        console.log(`找到 ${documents.length} 个文档`);

        // 为每个文档设置文件类型和日期
        for (const doc of documents) {
            // 随机选择一个文件类型
            const randomFileType = fileTypes[Math.floor(Math.random() * fileTypes.length)];
            
            // 生成一个随机日期（最近30天内）
            const now = new Date();
            const randomDaysAgo = Math.floor(Math.random() * 30);
            const randomDate = new Date(now.getTime() - randomDaysAgo * 24 * 60 * 60 * 1000);
            
            // 格式化日期为ISO字符串，但不包含时区信息（后端会处理）
            const formattedDate = randomDate.toISOString().slice(0, 19);
            
            console.log(`更新文档 ${doc.id}: ${doc.title}`);
            console.log(`  设置文件类型: ${randomFileType}`);
            console.log(`  设置日期: ${formattedDate}`);
            
            // 更新文档 - 保留原有的title和content
            const updateData = {
                title: doc.title,
                content: doc.content,
                fileType: randomFileType,
                createdAt: formattedDate
            };
            
            try {
                await updateDocument(doc.id, updateData);
                console.log(`  ✓ 文档 ${doc.id} 更新成功`);
            } catch (error) {
                console.error(`  ✗ 文档 ${doc.id} 更新失败:`, error.message);
            }
        }
        
        console.log('所有文档更新完成！');
    } catch (error) {
        console.error('发生错误:', error);
    }
}

// 执行主函数
main();