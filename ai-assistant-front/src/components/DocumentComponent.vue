<template>
  <div class="document-container">
    <div class="document-header">
      <h2>文档管理</h2>
      <n-button type="primary" @click="showAddModal = true">
        <template #icon>
          <n-icon><add-outline /></n-icon>
        </template>
        添加文档
      </n-button>
    </div>
    
    <div class="document-list">
      <n-spin :show="loading">
        <n-empty v-if="documents.length === 0 && !loading" description="暂无文档" />
        
        <n-card v-for="doc in documents" :key="doc.id" class="document-item">
          <template #header>
            <div class="document-title">{{ doc.title }}</div>
          </template>
          <div class="document-content">{{ doc.content }}</div>
          <template #footer>
            <div class="document-actions">
              <n-button size="small" @click="editDocument(doc)">
                <template #icon>
                  <n-icon><create-outline /></n-icon>
                </template>
                编辑
              </n-button>
              <n-button size="small" type="error" @click="confirmDelete(doc)">
                <template #icon>
                  <n-icon><trash-outline /></n-icon>
                </template>
                删除
              </n-button>
            </div>
          </template>
        </n-card>
      </n-spin>
    </div>
    
    <!-- 添加/编辑文档模态框 -->
    <n-modal
      v-model:show="showAddModal"
      :title="editingDocument ? '编辑文档' : '添加文档'"
      :mask-closable="false"
      preset="card"
      style="max-width: 600px"
    >
      <n-form
        ref="formRef"
        :model="documentForm"
        :rules="rules"
        label-placement="left"
        label-width="80"
        require-mark-placement="right-hanging"
      >
        <n-form-item label="标题" path="title">
          <n-input
            v-model:value="documentForm.title"
            placeholder="请输入文档标题"
          />
        </n-form-item>
        <n-form-item label="内容" path="content">
          <n-input
            v-model:value="documentForm.content"
            type="textarea"
            placeholder="请输入文档内容"
            :rows="6"
          />
        </n-form-item>
      </n-form>
      <template #footer>
        <n-space justify="end">
          <n-button @click="showAddModal = false">取消</n-button>
          <n-button type="primary" @click="saveDocument" :loading="saving">
            {{ editingDocument ? '更新' : '添加' }}
          </n-button>
        </n-space>
      </template>
    </n-modal>
    
    <!-- 删除确认对话框 -->
    <n-modal
      v-model:show="showDeleteModal"
      preset="dialog"
      title="确认删除"
      content="确定要删除这个文档吗？此操作不可恢复。"
      positive-text="确认"
      negative-text="取消"
      @positive-click="deleteDocument"
      @negative-click="showDeleteModal = false"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import {
  NButton,
  NIcon,
  NCard,
  NSpin,
  NEmpty,
  NModal,
  NForm,
  NFormItem,
  NInput,
  NSpace,
  useMessage
} from 'naive-ui';
import { AddOutline, CreateOutline, TrashOutline } from '@vicons/ionicons5';
import { documentApi } from '@/services/api';

const message = useMessage();

interface Document {
  id: number;
  title: string;
  content: string;
}

const documents = ref<Document[]>([]);
const loading = ref(false);
const saving = ref(false);
const showAddModal = ref(false);
const showDeleteModal = ref(false);
const editingDocument = ref<Document | null>(null);
const documentToDelete = ref<Document | null>(null);

const formRef = ref();
const documentForm = reactive({
  title: '',
  content: ''
});

const rules = {
  title: {
    required: true,
    message: '请输入文档标题',
    trigger: 'blur'
  },
  content: {
    required: true,
    message: '请输入文档内容',
    trigger: 'blur'
  }
};

// 获取所有文档
const fetchDocuments = async () => {
  loading.value = true;
  try {
    const response = await documentApi.getAllDocuments();
    // 后端返回的是分页数据，需要从content字段获取实际文档列表
    documents.value = response.content || [];
  } catch (error) {
    message.error('获取文档列表失败');
    console.error('获取文档列表错误:', error);
  } finally {
    loading.value = false;
  }
};

// 编辑文档
const editDocument = (doc: Document) => {
  editingDocument.value = doc;
  documentForm.title = doc.title;
  documentForm.content = doc.content;
  showAddModal.value = true;
};

// 确认删除
const confirmDelete = (doc: Document) => {
  documentToDelete.value = doc;
  showDeleteModal.value = true;
};

// 删除文档
const deleteDocument = async () => {
  if (!documentToDelete.value) return;
  
  try {
    await documentApi.deleteDocument(documentToDelete.value.id);
    message.success('文档删除成功');
    await fetchDocuments();
  } catch (error) {
    message.error('删除文档失败');
    console.error('删除文档错误:', error);
  } finally {
    showDeleteModal.value = false;
    documentToDelete.value = null;
  }
};

// 保存文档
const saveDocument = async () => {
  if (!formRef.value) return;
  
  try {
    await formRef.value.validate();
    saving.value = true;
    
    if (editingDocument.value) {
      // 更新文档
      await documentApi.updateDocument(editingDocument.value.id, {
        title: documentForm.title,
        content: documentForm.content
      });
      message.success('文档更新成功');
    } else {
      // 添加文档
      await documentApi.addDocument({
        title: documentForm.title,
        content: documentForm.content
      });
      message.success('文档添加成功');
    }
    
    showAddModal.value = false;
    resetForm();
    await fetchDocuments();
  } catch (error) {
    message.error(editingDocument.value ? '更新文档失败' : '添加文档失败');
    console.error('保存文档错误:', error);
  } finally {
    saving.value = false;
  }
};

// 重置表单
const resetForm = () => {
  editingDocument.value = null;
  documentForm.title = '';
  documentForm.content = '';
  if (formRef.value) {
    formRef.value.restoreValidation();
  }
};

onMounted(() => {
  fetchDocuments();
});
</script>

<style scoped>
.document-container {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.document-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.document-list {
  flex: 1;
  overflow-y: auto;
}

.document-item {
  margin-bottom: 16px;
}

.document-title {
  font-weight: bold;
  font-size: 16px;
}

.document-content {
  color: var(--n-text-color-2);
  white-space: pre-wrap;
  word-break: break-word;
}

.document-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
</style>