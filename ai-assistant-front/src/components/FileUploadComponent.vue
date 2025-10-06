<template>
  <div class="file-upload-container">
    <n-upload
      ref="uploadRef"
      v-model:file-list="fileList"
      :max="5"
      :disabled="uploading"
      :show-file-list="true"
      :on-before-upload="beforeUpload"
      :on-change="handleChange"
      :on-remove="handleRemove"
      :on-finish="handleFinish"
      :on-error="handleError"
      :default-upload="false"
      :custom-request="customUpload"
      accept=".pdf,.doc,.docx,.xls,.xlsx,.txt"
    >
      <n-upload-dragger>
          <div style="margin-bottom: 12px">
            <n-icon size="48" :depth="3">
              <document-text-outline />
            </n-icon>
          </div>
          <n-text style="font-size: 16px">
            点击或拖动文件到该区域来上传
          </n-text>
          <n-p depth="3" style="margin: 8px 0 0 0">
            支持单个或批量上传，文件类型：PDF、Word、Excel、TXT，单次最多5个文件
          </n-p>
        </n-upload-dragger>
    </n-upload>
    
    <!-- 手动上传按钮 -->
    <div v-if="fileList.length > 0" class="manual-upload-button">
      <n-button type="primary" @click="submitUpload" :loading="uploading" :disabled="uploading">
        <template #icon>
          <n-icon><cloud-upload-outline /></n-icon>
        </template>
        开始上传
      </n-button>
    </div>
    
    <div v-if="uploading" class="upload-progress">
      <n-progress type="line" :percentage="uploadProgress" :height="2" />
      <n-text depth="3">正在上传并解析文件...</n-text>
    </div>
    
    <div v-if="uploadResult" class="upload-result">
      <n-alert :type="uploadResult.success ? 'success' : 'error'" :title="uploadResult.title" closable>
        {{ uploadResult.message }}
      </n-alert>
    </div>
    
    <div v-if="parsedDocuments.length > 0" class="parsed-documents">
      <h3>解析结果</h3>
      <n-card v-for="(doc, index) in parsedDocuments" :key="index" class="parsed-document-item">
        <template #header>
          <div class="document-title">{{ doc.title }}</div>
        </template>
        <div class="document-meta">
          <n-tag :type="getFileTypeTagType(doc.fileType)" size="small">
            {{ doc.fileType }}
          </n-tag>
          <n-text depth="3" style="margin-left: 8px">
            {{ doc.fileSize }}
          </n-text>
        </div>
        <div class="document-content-preview">
          {{ doc.contentPreview }}
        </div>
        
        <!-- 分类和标签选择 -->
        <div class="category-tag-selection">
          <n-form-item label="分类" path="categoryIds">
            <n-select
              v-model:value="selectedCategoryIds"
              multiple
              :options="categoryOptions"
              placeholder="请选择分类"
              clearable
            />
          </n-form-item>
          <n-form-item label="标签" path="tagIds">
            <n-select
              v-model:value="selectedTagIds"
              multiple
              :options="tagOptions"
              placeholder="请选择标签"
              clearable
            />
          </n-form-item>
        </div>
      </n-card>
      
      <!-- 添加确认提交按钮 -->
      <div class="upload-actions">
        <n-space justify="end">
          <n-button type="primary" @click="confirmUpload" :loading="uploading">
            <template #icon>
              <n-icon><checkmark-outline /></n-icon>
            </template>
            确认上传
          </n-button>
        </n-space>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import {
  NUpload,
  NUploadDragger,
  NIcon,
  NText,
  NP,
  NProgress,
  NAlert,
  NCard,
  NTag,
  NSpace,
  NButton,
  NFormItem,
  NSelect,
  useMessage
} from 'naive-ui';
import { CloudUploadOutline, DocumentTextOutline, CheckmarkOutline } from '@vicons/ionicons5';
import { documentApi } from '../services/api';

const message = useMessage();
const emit = defineEmits(['upload-success', 'upload-error']);

const uploadRef = ref();
const fileList = ref([]);
const uploading = ref(false);
const uploadProgress = ref(0);
const uploadResult = ref(null);
const parsedDocuments = ref([]);
const selectedCategoryIds = ref([]);
const selectedTagIds = ref([]);
const categoryOptions = ref([]);
const tagOptions = ref([]);

// 上传前检查
const beforeUpload = async ({ file }) => {
  // 检查文件类型是否支持
  try {
    const response = await documentApi.checkFileType(file.file);
    if (!response.supported) {
      message.error(`不支持的文件类型: ${file.name}`);
      return false;
    }
    return true;
  } catch (error) {
    message.error('检查文件类型失败');
    return false;
  }
};

// 自定义上传方法
const customUpload = async ({ file, onFinish, onError, onProgress }) => {
  uploading.value = true;
  uploadProgress.value = 0;
  uploadResult.value = null;
  parsedDocuments.value = [];
  
  // 确保文件对象有ID
  if (!file.id) {
    file.id = `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
  
  // 更新文件列表中的文件对象，确保ID一致
  const fileIndex = fileList.value.findIndex(f => f.name === file.name && f.size === file.size);
  if (fileIndex !== -1) {
    fileList.value[fileIndex].id = file.id;
  }
  
  try {
    // 模拟上传进度
    const progressInterval = setInterval(() => {
      if (uploadProgress.value < 90) {
        uploadProgress.value += 10;
        onProgress({ percent: uploadProgress.value });
      }
    }, 200);
    
    // 调用上传API
    const response = await documentApi.uploadAndParseFile(file.file);
    
    clearInterval(progressInterval);
    uploadProgress.value = 100;
    onProgress({ percent: 100 });
    
    // 处理上传结果 - 后端返回的是单个Document对象，axios拦截器已经解包
    if (response && response.id) {
      // 将单个文档对象添加到解析结果数组中
      parsedDocuments.value = [{
        id: response.id,
        title: response.title,
        content: response.content,
        contentPreview: response.content ? response.content.substring(0, 200) + (response.content.length > 200 ? '...' : '') : '',
        fileType: file.name.split('.').pop().toUpperCase(),
        fileSize: formatFileSize(file.size)
      }];
      uploadResult.value = {
        success: true,
        title: '上传成功',
        message: '文件上传并解析成功，请点击"确认上传"按钮完成最终确认'
      };
      
      // 注意：后端已经将文档保存到数据库，这里不需要再次保存
      console.log('文件上传成功，文档ID:', response.id);
      
      // 不再自动触发确认上传，让用户手动确认
      
      // 使用Naive UI期望的格式调用onFinish
      // 第一个参数是文件对象，第二个参数是响应对象
      onFinish(file, response);
    } else {
      uploadResult.value = {
        success: false,
        title: '解析失败',
        message: '文件上传成功，但解析失败'
      };
      onError(new Error('文件解析失败'));
      emit('upload-error', '文件解析失败');
    }
  } catch (error) {
    console.error('文件上传错误:', error);
    uploadResult.value = {
      success: false,
      title: '上传失败',
      message: error.response?.data?.message || error.message || '文件上传失败，请重试'
    };
    onError(error);
    emit('upload-error', error);
  } finally {
    uploading.value = false;
    setTimeout(() => {
      uploadProgress.value = 0;
    }, 1000);
  }
};

// 手动提交上传
const submitUpload = () => {
  if (fileList.value.length === 0) {
    message.warning('请先选择要上传的文件');
    return;
  }
  
  // 使用uploadRef的submit方法触发上传
  if (uploadRef.value) {
    uploadRef.value.submit();
  }
};

// 文件变化
const handleChange = ({ file, fileList: newFileList, event }) => {
  // 为文件对象设置ID，如果还没有ID的话
  if (!file.id) {
    file.id = `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
  
  // 更新文件列表，确保所有文件都有ID
  fileList.value = newFileList.map(f => {
    if (!f.id) {
      f.id = `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }
    return f;
  });
  
  // 不再自动触发上传，等待用户点击"开始上传"按钮
};

// 文件移除
const handleRemove = ({ file, fileList: newFileList }) => {
  fileList.value = newFileList;
};

// 处理上传完成事件
const handleFinish = ({ file, response }) => {
  console.log('上传完成:', file.name, response ? response : '无响应数据');
  console.log('文件ID:', file.id);
  console.log('文件对象详情:', file);
  console.log('响应对象详情:', response);
  
  // 更新文件列表中的文件状态
  const fileIndex = fileList.value.findIndex(f => f.id === file.id);
  if (fileIndex !== -1) {
    fileList.value[fileIndex].status = 'finished';
    // 如果响应存在且包含URL，则更新文件URL
    if (response && response.url) {
      fileList.value[fileIndex].url = response.url;
    }
  }
};

// 上传错误
const handleError = ({ file, event }) => {
  uploading.value = false;
  uploadProgress.value = 0;
  uploadResult.value = {
    success: false,
    title: '上传失败',
    message: '文件上传过程中发生错误'
  };
  emit('upload-error', event);
};

// 格式化文件大小
const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// 获取文件类型标签样式
const getFileTypeTagType = (fileType) => {
  switch (fileType.toLowerCase()) {
    case 'pdf':
      return 'error';
    case 'doc':
    case 'docx':
      return 'info';
    case 'xls':
    case 'xlsx':
      return 'success';
    case 'txt':
      return 'warning';
    default:
      return 'default';
  }
};

// 确认上传
const confirmUpload = async () => {
  // 发送上传成功事件，通知父组件刷新文档列表
  if (parsedDocuments.value.length > 0) {
    try {
      // 为每个文档设置分类和标签
      for (const doc of parsedDocuments.value) {
        if (selectedCategoryIds.value.length > 0 || selectedTagIds.value.length > 0) {
          await documentApi.setDocumentCategoriesAndTags(doc.id, {
            categoryIds: selectedCategoryIds.value,
            tagIds: selectedTagIds.value
          });
        }
      }
      
      message.success('文档已成功上传并保存到知识库');
      emit('upload-success', parsedDocuments.value);
      // 清空解析结果和文件列表
      parsedDocuments.value = [];
      selectedCategoryIds.value = [];
      selectedTagIds.value = [];
      fileList.value = [];
      uploadResult.value = null;
    } catch (error) {
      message.error('设置文档分类和标签失败');
      console.error('设置文档分类和标签错误:', error);
    }
  } else {
    message.warning('没有可确认的文档');
  }
};

// 获取所有分类
const fetchCategories = async () => {
  try {
    const response = await documentApi.getAllCategories();
    categoryOptions.value = response.map(category => ({
      label: category.name,
      value: category.id
    }));
  } catch (error) {
    message.error('获取分类列表失败');
    console.error('获取分类列表错误:', error);
  }
};

// 获取所有标签
const fetchTags = async () => {
  try {
    const response = await documentApi.getAllTags();
    tagOptions.value = response.map(tag => ({
      label: tag.name,
      value: tag.id
    }));
  } catch (error) {
    message.error('获取标签列表失败');
    console.error('获取标签列表错误:', error);
  }
};

// 组件挂载时获取分类和标签列表
onMounted(() => {
  fetchCategories();
  fetchTags();
});
</script>

<style scoped>
.file-upload-container {
  width: 100%;
}

.upload-progress {
  margin-top: 16px;
}

.upload-result {
  margin-top: 16px;
}

.parsed-documents {
  margin-top: 24px;
}

.parsed-documents h3 {
  margin-bottom: 16px;
  font-size: 16px;
  font-weight: 500;
}

.parsed-document-item {
  margin-bottom: 16px;
}

.document-title {
  font-weight: bold;
  font-size: 16px;
}

.document-meta {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
}

.document-content-preview {
  color: var(--n-text-color-2);
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 100px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.category-tag-selection {
  margin-top: 12px;
}

.upload-actions {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}

.manual-upload-button {
  margin-top: 16px;
  display: flex;
  justify-content: center;
}
</style>