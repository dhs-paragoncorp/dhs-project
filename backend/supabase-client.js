const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabaseEnabled = process.env.SUPABASE_ENABLED === 'true';

let client = null;
let status = 'disabled';

if (supabaseEnabled) {
    if (!supabaseUrl || !supabaseKey) {
        status = 'missing_credentials';
    } else {
        try {
            client = createClient(supabaseUrl, supabaseKey, {
                auth: { persistSession: false, autoRefreshToken: false }
            });
            status = 'configured';
        } catch (error) {
            status = 'error';
        }
    }
}

async function isAvailable() {
    if (!client) return false;
    const { error } = await client.from('app_state').select('key').limit(1);
    if (error) {
        status = 'error';
        return false;
    }
    status = 'connected';
    return true;
}

async function getRows(table, options = {}) {
    if (!client) throw new Error('Supabase belum dikonfigurasi.');
    let query = client.from(table).select(options.select || '*');
    if (options.order) query = query.order(options.order.column, { ascending: options.order.ascending !== false });
    if (options.limit) query = query.limit(options.limit);
    if (options.eq) {
        Object.entries(options.eq).forEach(([column, value]) => {
            query = query.eq(column, value);
        });
    }
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
}

async function upsertRows(table, rows, options = {}) {
    if (!client) throw new Error('Supabase belum dikonfigurasi.');
    let query = client.from(table).upsert(rows, options);
    const { data, error } = await query.select();
    if (error) throw error;
    return data || [];
}

async function insertRow(table, row) {
    if (!client) throw new Error('Supabase belum dikonfigurasi.');
    const { data, error } = await client.from(table).insert(row).select().single();
    if (error) throw error;
    return data;
}

async function updateRows(table, values, filters) {
    if (!client) throw new Error('Supabase belum dikonfigurasi.');
    let query = client.from(table).update(values);
    Object.entries(filters).forEach(([column, value]) => {
        query = query.eq(column, value);
    });
    const { data, error } = await query.select();
    if (error) throw error;
    return data || [];
}

async function deleteRows(table, filters) {
    if (!client) throw new Error('Supabase belum dikonfigurasi.');
    let query = client.from(table).delete();
    Object.entries(filters).forEach(([column, value]) => {
        query = query.eq(column, value);
    });
    const { error } = await query;
    if (error) throw error;
}

module.exports = {
    client,
    getStatus: () => status,
    isAvailable,
    getRows,
    upsertRows,
    insertRow,
    updateRows,
    deleteRows
};
