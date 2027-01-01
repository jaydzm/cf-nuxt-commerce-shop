<script setup lang="ts">
import { push } from 'notivue';

useSeoMeta({ robots: 'noindex, nofollow' });

const IMG_BASE = 'https://img2.toptea.top';
// 从图片 URL 还原 R2 key（兼容新旧图片域名 img2/img 与旧 /img/ 前缀）
function toKey(u?: string): string {
  if (!u) return '';
  return u.replace(/^https?:\/\/(?:img2|img)\.toptea\.top\//, '').replace(/^\/img\//, '');
}

const { token, setToken, auth } = useAdmin();

const password = ref('');
const busy = ref(false);
const tab = ref<'products' | 'orders'>('products');

const products = ref<any[]>([]);
const orders = ref<any[]>([]);
const editing = ref(false);
const form = ref<any>({
  id: null, name: '', category: '', description: '',
  regular_price: 0, sale_price: 0, stock: 0, image_key: '', gallery_keys: '', status: 'published',
});

async function login() {
  busy.value = true;
  try {
    const res = await $fetch('/api/admin/login', { method: 'POST', body: { password: password.value } });
    setToken(res.token);
    password.value = '';
    push.success('登录成功');
    await Promise.all([loadProducts(), loadOrders()]);
  } catch (e: any) {
    push.error(e?.data?.statusMessage || '登录失败');
  } finally {
    busy.value = false;
  }
}

async function loadProducts() {
  const res = await $fetch('/api/admin/products', { headers: auth() });
  products.value = res.products || [];
}

async function loadOrders() {
  const res = await $fetch('/api/admin/orders', { headers: auth() });
  orders.value = res.orders || [];
}

function resetForm() {
  form.value = {
    id: null, name: '', category: '', description: '',
    regular_price: 0, sale_price: 0, stock: 0, image_key: '', gallery_keys: '', status: 'published',
  };
  editing.value = false;
}

function editProduct(p: any) {
  form.value = {
    id: p.databaseId, name: p.name, category: p.category || '', description: p.description || '',
    regular_price: p.regularPrice, sale_price: p.salePrice, stock: p.stock ?? 0,
    image_key: toKey(p.image?.sourceUrl),
    gallery_keys: (p.galleryImages?.nodes || []).map((n: any) => toKey(n.sourceUrl)).join(','),
    status: p.status || 'published',
  };
  editing.value = true;
}

async function saveProduct() {
  if (!form.value.name) { push.error('名称必填'); return; }
  busy.value = true;
  try {
    const body = { ...form.value };
    if (form.value.id) {
      await $fetch(`/api/admin/products/${form.value.id}`, { method: 'PATCH', headers: auth(), body });
    } else {
      await $fetch('/api/admin/products', { method: 'POST', headers: auth(), body });
    }
    push.success('已保存');
    resetForm();
    await loadProducts();
  } catch (e: any) {
    push.error(e?.data?.statusMessage || '保存失败');
  } finally {
    busy.value = false;
  }
}

async function removeProduct(p: any) {
  if (!confirm(`删除「${p.name}」？`)) return;
  await $fetch(`/api/admin/products/${p.databaseId}`, { method: 'DELETE', headers: auth() });
  push.success('已删除');
  await loadProducts();
}

// 浏览器端按目标宽度画到 Canvas 导出 blob；失败返回 null（回退原图）
function makeScaledBlob(file: File, maxW: number, mime: string, quality: number): Promise<Blob | null> {
  return new Promise(resolve => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      let w = img.width;
      let h = img.height;
      if (w > maxW) { h = Math.round((h * maxW) / w); w = maxW; }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) { resolve(null); return; }
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob(blob => resolve(blob), mime, quality);
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
    img.src = url;
  });
}

// 列表缩略图：宽 500，统一 WebP q72
function makeThumb(file: File): Promise<Blob | null> {
  return makeScaledBlob(file, 500, 'image/webp', 0.72);
}

// 详情图集：宽不超过 1000，统一 WebP q75
function makeDetail(file: File): Promise<Blob | null> {
  return makeScaledBlob(file, 1000, 'image/webp', 0.75);
}

async function uploadImage(ev: Event, field: 'image_key' | 'gallery_keys') {
  const file = (ev.target as HTMLInputElement).files?.[0];
  if (!file) return;
  const [thumb, detail] = await Promise.all([makeThumb(file), makeDetail(file)]);
  const fd = new FormData();
  fd.append('file', file);
  if (thumb) fd.append('file_thumb', thumb, file.name);
  if (detail) fd.append('file_detail', detail, `${file.name}.webp`);
  const res = await $fetch('/api/admin/upload', { method: 'POST', headers: auth(), body: fd });
  if (field === 'image_key') {
    form.value.image_key = res.key;
  } else {
    const prev = form.value.gallery_keys ? form.value.gallery_keys.split(',') : [];
    form.value.gallery_keys = [...prev, res.key].join(',');
  }
  push.success('图片已上传');
}

async function changeOrderStatus(id: number, status: string) {
  await $fetch(`/api/admin/orders/${id}`, { method: 'PATCH', headers: auth(), body: { status } });
  await loadOrders();
}

const statusText: Record<string, string> = { pending: '待处理', processing: '处理中', completed: '已完成', cancelled: '已取消' };

onMounted(async () => {
  if (token.value) {
    await Promise.all([loadProducts(), loadOrders()]);
  }
});
</script>

<template>
  <div class="max-w-6xl mx-auto p-4 lg:p-6">
    <!-- 登录 -->
    <div v-if="!token" class="max-w-sm mx-auto mt-24 bg-white dark:bg-neutral-900 rounded-2xl p-6 shadow">
      <h1 class="text-xl font-bold mb-4">后台登录</h1>
      <input v-model="password" type="password" placeholder="后台密码" class="w-full bg-neutral-100 dark:bg-neutral-800 rounded-xl px-4 py-3 mb-4 outline-none" @keyup.enter="login" />
      <button :disabled="busy" @click="login" class="w-full bg-brand text-white rounded-xl py-3 font-semibold disabled:opacity-50">登录</button>
    </div>

    <template v-else>
      <!-- 标签页 -->
      <div class="flex gap-2 mb-5">
        <button @click="tab = 'products'" :class="['px-4 py-2 rounded-full font-semibold', tab === 'products' ? 'bg-black text-white dark:bg-white dark:text-black' : 'bg-neutral-100 dark:bg-neutral-800']">商品管理</button>
        <button @click="tab = 'orders'" :class="['px-4 py-2 rounded-full font-semibold', tab === 'orders' ? 'bg-black text-white dark:bg-white dark:text-black' : 'bg-neutral-100 dark:bg-neutral-800']">订单管理（{{ orders.length }}）</button>
        <button @click="setToken('')" class="ml-auto text-sm text-neutral-500">退出登录</button>
      </div>

      <!-- 商品 -->
      <div v-if="tab === 'products'">
        <div class="bg-white dark:bg-neutral-900 rounded-2xl p-5 mb-5">
          <h2 class="font-bold mb-3">{{ editing ? '编辑商品' : '新增商品' }}</h2>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input v-model="form.name" placeholder="名称 *" class="bg-neutral-100 dark:bg-neutral-800 rounded-xl px-4 py-2.5 outline-none" />
            <input v-model="form.category" placeholder="分类" class="bg-neutral-100 dark:bg-neutral-800 rounded-xl px-4 py-2.5 outline-none" />
            <div class="flex gap-2">
              <input v-model.number="form.regular_price" type="number" min="0" placeholder="原价" class="bg-neutral-100 dark:bg-neutral-800 rounded-xl px-4 py-2.5 outline-none flex-1" />
              <input v-model.number="form.sale_price" type="number" min="0" placeholder="售价" class="bg-neutral-100 dark:bg-neutral-800 rounded-xl px-4 py-2.5 outline-none flex-1" />
              <input v-model.number="form.stock" type="number" min="0" placeholder="库存" class="bg-neutral-100 dark:bg-neutral-800 rounded-xl px-4 py-2.5 outline-none flex-1" />
            </div>
            <textarea v-model="form.description" rows="3" placeholder="描述" class="bg-neutral-100 dark:bg-neutral-800 rounded-xl px-4 py-2.5 outline-none md:col-span-2"></textarea>
            <div class="flex gap-3 items-center md:col-span-2">
              <label class="text-sm">主图：</label>
              <input type="file" accept="image/*" @change="uploadImage($event, 'image_key')" />
              <img v-if="form.image_key" :src="`${IMG_BASE}/${form.image_key}`" class="w-12 h-12 object-cover rounded-lg" />
              <label class="text-sm ml-3">画廊：</label>
              <input type="file" accept="image/*" @change="uploadImage($event, 'gallery_keys')" />
              <span v-for="k in form.gallery_keys ? form.gallery_keys.split(',') : []" :key="k" class="inline-flex">
                <img :src="`${IMG_BASE}/${k}`" class="w-12 h-12 object-cover rounded-lg mr-1" />
              </span>
            </div>
            <select v-model="form.status" class="bg-neutral-100 dark:bg-neutral-800 rounded-xl px-4 py-2.5 outline-none">
              <option value="published">上架</option>
              <option value="draft">下架</option>
            </select>
          </div>
          <div class="flex gap-2 mt-4">
            <button @click="saveProduct" :disabled="busy" class="bg-brand text-white rounded-xl px-5 py-2.5 font-semibold disabled:opacity-50">保存</button>
            <button @click="resetForm" class="bg-neutral-100 dark:bg-neutral-800 rounded-xl px-5 py-2.5">清空</button>
          </div>
        </div>

        <div class="bg-white dark:bg-neutral-900 rounded-2xl p-5 overflow-x-auto">
          <table class="w-full text-sm">
            <thead>
              <tr class="text-left text-neutral-500">
                <th class="py-2">图片</th><th class="py-2">名称</th><th class="py-2">分类</th><th class="py-2">售价</th><th class="py-2">库存</th><th class="py-2">状态</th><th class="py-2">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in products" :key="p.databaseId" class="border-t border-neutral-100 dark:border-neutral-800">
                <td class="py-2"><img v-if="p.image?.sourceUrl" :src="p.image.sourceUrl" class="w-12 h-12 object-cover rounded-lg" /></td>
                <td class="py-2 font-medium">{{ p.name }}</td>
                <td class="py-2">{{ p.category }}</td>
                <td class="py-2">¥{{ p.salePrice > 0 && p.salePrice < p.regularPrice ? p.salePrice : p.regularPrice }}</td>
                <td class="py-2">{{ p.stock }}</td>
                <td class="py-2">{{ p.status === 'published' ? '上架' : '下架' }}</td>
                <td class="py-2">
                  <button @click="editProduct(p)" class="text-brand mr-3">编辑</button>
                  <button @click="removeProduct(p)" class="text-red-600">删除</button>
                </td>
              </tr>
              <tr v-if="!products.length"><td colspan="7" class="py-6 text-center text-neutral-500">暂无商品</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- 订单 -->
      <div v-else class="bg-white dark:bg-neutral-900 rounded-2xl p-5 overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="text-left text-neutral-500">
              <th class="py-2">订单号</th><th class="py-2">联系人</th><th class="py-2">电话</th><th class="py-2">地址</th><th class="py-2">商品</th><th class="py-2">合计</th><th class="py-2">状态</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="o in orders" :key="o.id" class="border-t border-neutral-100 dark:border-neutral-800">
              <td class="py-2 font-medium">{{ o.order_number }}</td>
              <td class="py-2">{{ o.first_name }} {{ o.last_name }}</td>
              <td class="py-2">{{ o.phone }}</td>
              <td class="py-2 max-w-[180px]">{{ o.city }} {{ o.address }}</td>
              <td class="py-2">
                <div v-for="(it, i) in o.items" :key="i">{{ it.name }} ×{{ it.quantity }}</div>
              </td>
              <td class="py-2">¥{{ o.total }}</td>
              <td class="py-2">
                <select :value="o.status" @change="changeOrderStatus(o.id, ($event.target as HTMLSelectElement).value)" class="bg-neutral-100 dark:bg-neutral-800 rounded-lg px-2 py-1.5 outline-none">
                  <option value="pending">待处理</option>
                  <option value="processing">处理中</option>
                  <option value="completed">已完成</option>
                  <option value="cancelled">已取消</option>
                </select>
              </td>
            </tr>
            <tr v-if="!orders.length"><td colspan="7" class="py-6 text-center text-neutral-500">暂无订单</td></tr>
          </tbody>
        </table>
      </div>
    </template>
  </div>
</template>
