const axios = require('axios');

async function testUpdate() {
  try {
    // 获取文档ID为5的当前信息
    console.log('获取文档ID为5的当前信息...');
    const getResponse = await axios.get('http://localhost:8080/api/documents/5');
    const currentDoc = getResponse.data;
    console.log('当前文档信息:', {
      id: currentDoc.id,
      title: currentDoc.title,
      fileType: currentDoc.fileType,
      createdAt: currentDoc.createdAt
    });
    
    // 更新文档，只修改fileType和createdAt
    console.log('\n更新文档的fileType和createdAt...');
    const updateData = {
      title: currentDoc.title,
      content: currentDoc.content,
      fileType: 'DOCX',  // 设置为DOCX
      createdAt: '2025-10-07T08:11:15'  // 设置新的创建时间
    };
    
    const updateResponse = await axios.put(`http://localhost:8080/api/documents/5`, updateData);
    console.log('更新响应:', {
      id: updateResponse.data.id,
      title: updateResponse.data.title,
      fileType: updateResponse.data.fileType,
      createdAt: updateResponse.data.createdAt
    });
    
    // 再次获取文档信息，验证更新
    console.log('\n验证更新结果...');
    const verifyResponse = await axios.get('http://localhost:8080/api/documents/5');
    const updatedDoc = verifyResponse.data;
    console.log('更新后的文档信息:', {
      id: updatedDoc.id,
      title: updatedDoc.title,
      fileType: updatedDoc.fileType,
      createdAt: updatedDoc.createdAt
    });
    
  } catch (error) {
    console.error('操作失败:', error.response ? error.response.data : error.message);
  }
}

testUpdate();