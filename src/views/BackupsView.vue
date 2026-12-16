<template>
  <section class="content">
    <div class="page-heading">
      <div>
        <h1>备份与恢复</h1>
        <p>导出 15 张核心业务表的 SQL 快照、下载备份文件或执行数据恢复</p>
      </div>
      <div class="heading-actions">
        <el-button :loading="loading" @click="loadBackups">刷新列表</el-button>
        <el-button type="primary" :loading="creating" :disabled="!isAdmin" @click="handleCreate">
          ＋ 立即备份数据库
        </el-button>
      </div>
    </div>

    <el-alert
      v-if="!isAdmin"
      type="warning"
      show-icon
      :closable="false"
      style="margin-bottom: 16px"
      title="当前账号为普通库管员角色，仅系统管理员 (ADMIN) 可执行数据库备份与恢复操作。"
    />

    <section class="table-panel module-panel">
      <div class="summary-row">
        <div>
          <span>备份文件总数</span>
          <b>{{ backups.length }}</b>
        </div>
        <div>
          <span>最新备份时间</span>
          <b>{{ backups[0]?.createTime || '-' }}</b>
        </div>
        <div>
          <span>备份覆盖范围</span>
          <b>15 张 WMS 核心表</b>
        </div>
      </div>

      <el-table v-loading="loading" :data="backups" stripe>
        <el-table-column type="index" label="序号" width="66" align="center" />
        <el-table-column prop="fileName" label="备份文件名" min-width="260" />
        <el-table-column label="文件大小" width="140" align="right">
          <template #default="{ row }">{{ formatSize(row.sizeBytes) }}</template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" width="180" />
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleDownload(row)">下载 SQL</el-button>
            <el-button
              link
              type="danger"
              :disabled="!isAdmin"
              :loading="restoringFile === row.fileName"
              @click="handleRestore(row)"
            >
              恢复此备份
            </el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无数据库备份记录，点击右上角立即创建备份" :image-size="72" />
        </template>
      </el-table>
    </section>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  createBackupApi,
  getBackupDownloadUrl,
  listBackupsApi,
  restoreBackupApi,
  type BackupFileItem,
} from '../api/backup';
import { authState } from '../utils/auth';

const loading = ref(false);
const creating = ref(false);
const restoringFile = ref('');
const backups = ref<BackupFileItem[]>([]);

const isAdmin = computed(() => {
  const role = (authState.user?.role || '').toUpperCase();
  return role === 'ADMIN' || role === 'ROLE_ADMIN';
});

function formatSize(bytes?: number): string {
  const val = Number(bytes) || 0;
  if (val < 1024) return `${val} B`;
  if (val < 1024 * 1024) return `${(val / 1024).toFixed(1)} KB`;
  return `${(val / (1024 * 1024)).toFixed(2)} MB`;
}

async function loadBackups(): Promise<void> {
  loading.value = true;
  try {
    backups.value = (await listBackupsApi()) || [];
  } catch {
    // 拦截器已提示
  } finally {
    loading.value = false;
  }
}

async function handleCreate(): Promise<void> {
  creating.value = true;
  try {
    const file = await createBackupApi();
    ElMessage.success(`备份创建成功：${file.fileName}`);
    await loadBackups();
  } catch {
    // 拦截器已提示
  } finally {
    creating.value = false;
  }
}

function handleDownload(row: BackupFileItem): void {
  const url = getBackupDownloadUrl(row.fileName);
  window.open(url, '_blank');
}

async function handleRestore(row: BackupFileItem): Promise<void> {
  try {
    await ElMessageBox.confirm(
      `确定使用备份文件「${row.fileName}」覆盖恢复当前数据库吗？恢复过程中将重建并回填相关业务表，当前未备份的数据将被覆盖！`,
      '高风险操作确认',
      {
        type: 'warning',
        confirmButtonText: '确认恢复',
        cancelButtonText: '取消',
        confirmButtonClass: 'el-button--danger',
      },
    );
  } catch {
    return;
  }

  restoringFile.value = row.fileName;
  try {
    const res = await restoreBackupApi(row.fileName);
    ElMessage.success(
      `数据库已从 ${res.fileName} 恢复成功（恢复 ${res.restoredTables} 张表，执行 ${res.executedStatements} 条语句）`,
    );
  } catch {
    // 拦截器已提示
  } finally {
    restoringFile.value = '';
  }
}

onMounted(loadBackups);
</script>

<style scoped>
.heading-actions {
  display: flex;
  gap: 10px;
}
</style>
