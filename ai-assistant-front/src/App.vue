<script setup lang="ts">
import { NLayout, NLayoutHeader, NLayoutContent, NTabs, NTabPane, NMessageProvider } from 'naive-ui';
import ChatComponent from './components/ChatComponent.vue';
import DocumentComponent from './components/DocumentComponent.vue';
</script>

<template>
  <n-message-provider>
    <n-layout class="layout">
      <n-layout-header class="header">
        <div class="header-content">
          <h1>AI 知识库问答系统</h1>
        </div>
      </n-layout-header>
      <n-layout-content class="content">
        <n-tabs type="line" animated>
          <n-tab-pane name="chat" tab="AI 助手">
            <div class="tab-content">
              <ChatComponent />
            </div>
          </n-tab-pane>
          <n-tab-pane name="documents" tab="文档管理">
            <div class="tab-content">
              <DocumentComponent />
            </div>
          </n-tab-pane>
        </n-tabs>
      </n-layout-content>
    </n-layout>
  </n-message-provider>
</template>

<style scoped>
.layout {
  height: 100vh;
  width: 100vw;
}

.header {
  background-color: var(--n-primary-color);
  color: white;
  padding: 0 24px;
  height: 64px;
  display: flex;
  align-items: center;
}

.header-content {
  max-width: 1200px;
  margin: 0 auto;
  width: 100%;
}

.header h1 {
  margin: 0;
  font-size: 24px;
  font-weight: 500;
}

.content {
  padding: 24px;
  max-width: 1200px;
  margin: 0 auto;
  width: 100%;
  height: calc(100vh - 64px);
  overflow: hidden;
}

.tab-content {
  height: calc(100vh - 64px - 48px);
  overflow: hidden;
}
</style>
