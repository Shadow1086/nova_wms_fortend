<template>
  <div class="login-page">
    <div class="login-card">
      <div class="login-brand">
        <span class="brand-mark">星</span>
        <div>
          <h1>星辰 WMS 仓储管理系统</h1>
          <p>出库核心闭环 · 多仓实时库存 · 流水可追溯</p>
        </div>
      </div>

      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-position="top"
        size="large"
        @submit.prevent="handleLogin"
      >
        <el-form-item label="账号" prop="username">
          <el-input
            v-model.trim="form.username"
            placeholder="请输入用户名"
            autocomplete="username"
            clearable
          />
        </el-form-item>

        <el-form-item label="密码" prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="请输入密码"
            autocomplete="current-password"
            show-password
            @keyup.enter="handleLogin"
          />
        </el-form-item>

        <el-button
          type="primary"
          class="login-submit"
          :loading="submitting"
          native-type="submit"
        >
          登录系统
        </el-button>
      </el-form>

      <div class="demo-accounts">
        <div class="demo-title">演示账号快捷填充</div>
        <div class="demo-buttons">
          <el-button plain @click="fillDemo('admin', 'admin123')">
            系统管理员 (admin)
          </el-button>
          <el-button plain @click="fillDemo('operator', '123456')">
            库管员 (operator)
          </el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import { loginApi } from '../api/auth';
import { setAuth } from '../utils/auth';

const router = useRouter();
const route = useRoute();

const formRef = ref<FormInstance>();
const submitting = ref(false);

const form = reactive({
  username: '',
  password: '',
});

const rules: FormRules<typeof form> = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
};

function fillDemo(username: string, password: string): void {
  form.username = username;
  form.password = password;
}

async function handleLogin(): Promise<void> {
  if (!formRef.value || submitting.value) {
    return;
  }
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) {
    return;
  }

  submitting.value = true;
  try {
    const result = await loginApi({
      username: form.username,
      password: form.password,
    });
    setAuth(result.token, result.user);
    ElMessage.success(`欢迎回来，${result.user.displayName}`);
    const redirect = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/')
      ? route.query.redirect
      : '/dashboard';
    await router.replace(redirect === '/login' ? '/dashboard' : redirect);
  } catch {
    // 错误提示已由请求拦截器统一弹出
  } finally {
    submitting.value = false;
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
  background:
    radial-gradient(circle at 15% 20%, rgba(40, 100, 255, 0.14), transparent 38%),
    radial-gradient(circle at 85% 80%, rgba(16, 26, 45, 0.12), transparent 40%),
    #f4f7fb;
}

.login-card {
  width: 100%;
  max-width: 420px;
  background: #ffffff;
  border: 1px solid #e7edf5;
  border-radius: 12px;
  padding: 34px 32px 28px;
  box-shadow: 0 18px 42px rgba(16, 26, 45, 0.08);
}

.login-brand {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 26px;
}

.login-brand .brand-mark {
  width: 42px;
  height: 42px;
  border-radius: 10px;
  font-size: 20px;
  color: #ffffff;
  flex: none;
}

.login-brand h1 {
  margin: 0 0 4px;
  font-size: 20px;
  font-weight: 700;
  color: #182334;
}

.login-brand p {
  margin: 0;
  font-size: 12px;
  color: #7b8798;
}

.login-submit {
  width: 100%;
  margin-top: 6px;
}

.demo-accounts {
  margin-top: 22px;
  padding-top: 18px;
  border-top: 1px solid #eef2f7;
}

.demo-title {
  font-size: 12px;
  color: #7b8798;
  margin-bottom: 10px;
}

.demo-buttons {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.demo-buttons :deep(.el-button + .el-button) {
  margin-left: 0;
}
</style>
