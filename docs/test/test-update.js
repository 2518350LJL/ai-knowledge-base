const http = require('http');

// 获取文档5的详细信息
function getDocument(id) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 8080,
            path: `/api/documents/${id}`,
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
                    resolve({status: res.statusCode, data: jsonData});
                } catch (error) {
                    resolve({status: res.statusCode, data: data});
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

async function testUpdate() {
    try {
        console.log('获取文档5的详细信息...');
        const doc = await getDocument(5);
        console.log('原始文档:', JSON.stringify(doc, null, 2));
        
        console.log('\n更新文档5的fileType和createdAt...');
        const updateData = {
            title: doc.title,
            content: doc.content,
            fileType: 'PDF',
            createdAt: '2025-10-05T08:06:53'
        };
        
        const result = await updateDocument(5, updateData);
        console.log('更新结果:', result);
        
        console.log('\n再次获取文档5的详细信息...');
        const updatedDoc = await getDocument(5);
        console.log('更新后文档:', JSON.stringify(updatedDoc, null, 2));
    } catch (error) {
        console.error('发生错误:', error);
    }
}

testUpdate();