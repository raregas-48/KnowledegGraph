/** 后端 API 封装 */

const API = {
    base: '/api',

    async get(url) {
        const res = await fetch(this.base + url);
        if (!res.ok) throw new Error(`API error: ${res.status}`);
        return res.json();
    },

    async post(url, body) {
        const res = await fetch(this.base + url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });
        if (!res.ok) throw new Error(`API error: ${res.status}`);
        return res.json();
    },

    async put(url, body) {
        const res = await fetch(this.base + url, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });
        if (!res.ok) throw new Error(`API error: ${res.status}`);
        return res.json();
    },

    async del(url) {
        const res = await fetch(this.base + url, { method: 'DELETE' });
        if (!res.ok) throw new Error(`API error: ${res.status}`);
        return res.json();
    },

    /** 获取完整图谱 */
    getGraph(showAll = true) {
        return this.get(`/graph?show_all=${showAll}`);
    },

    /** 获取节点详情 */
    getNodeDetail(nodeId) {
        return this.get(`/node/${nodeId}`);
    },

    /** 搜索节点 */
    search(query) {
        return this.get(`/search?q=${encodeURIComponent(query)}`);
    },

    /** 获取统计 */
    getStats() {
        return this.get('/stats');
    },

    /** 获取所有跨关联 */
    getRelations() {
        return this.get('/relations');
    },

    /** 创建跨关联 */
    createRelation(relation) {
        return this.post('/relations', relation);
    },

    /** 删除跨关联 */
    deleteRelation(id) {
        return this.del(`/relations/${id}`);
    },

    /** 更新跨关联 */
    updateRelation(id, relation) {
        return this.put(`/relations/${id}`, relation);
    },
};
