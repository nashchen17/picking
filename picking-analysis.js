// 撿貨資料瀏覽頁面 - JavaScript 功能

// 全域變數
let searchResultData = [];
let inventoryData = [];
let currentDisplayData = [];
let selectedRows = new Set();

// DOM 元素
let backBtn, refreshBtn, selectAllCheckbox;
let partNumberFilter, versionFilter, stockStatusFilter;
let applyFilterBtn, clearFilterBtn;
let batchDateInput, applyBatchDateBtn;
let batchWriteDwgBtn, batchExportBtn, exportShippingListBtn, writeBackDwgBtn;
let dataTableBody, messageArea, messageText, closeMessageBtn;
let analysisSection;

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    console.log('撿貨資料瀏覽頁面載入完成');
    
    // 獲取DOM元素
    initializeElements();
    
    // 綁定事件
    bindEvents();
    
    // 載入資料
    loadDataFromStorage();
    
    // 初始化介面
    initializeInterface();
});

// 初始化DOM元素
function initializeElements() {
    backBtn = document.getElementById('backBtn');
    refreshBtn = document.getElementById('refreshBtn');
    selectAllCheckbox = document.getElementById('selectAllCheckbox');
    
    partNumberFilter = document.getElementById('partNumberFilter');
    versionFilter = document.getElementById('versionFilter');
    stockStatusFilter = document.getElementById('stockStatusFilter');
    
    applyFilterBtn = document.getElementById('applyFilterBtn');
    clearFilterBtn = document.getElementById('clearFilterBtn');
    
    batchDateInput = document.getElementById('batchDateInput');
    applyBatchDateBtn = document.getElementById('applyBatchDateBtn');
    
    batchWriteDwgBtn = document.getElementById('batchWriteDwgBtn');
    batchExportBtn = document.getElementById('batchExportBtn');
    
    exportShippingListBtn = document.getElementById('exportShippingListBtn');
    writeBackDwgBtn = document.getElementById('writeBackDwgBtn');
    
    dataTableBody = document.getElementById('dataTableBody');
    messageArea = document.getElementById('messageArea');
    messageText = document.getElementById('messageText');
    closeMessageBtn = document.getElementById('closeMessageBtn');
    analysisSection = document.getElementById('analysisSection');
}

// 綁定事件
function bindEvents() {
    backBtn.addEventListener('click', goBackToMain);
    refreshBtn.addEventListener('click', refreshData);
    selectAllCheckbox.addEventListener('change', toggleSelectAll);
    
    applyFilterBtn.addEventListener('click', applyFilters);
    clearFilterBtn.addEventListener('click', clearFilters);
    
    applyBatchDateBtn.addEventListener('click', applyBatchDate);
    
    batchWriteDwgBtn.addEventListener('click', batchWriteDwg);
    batchExportBtn.addEventListener('click', batchExportShipping);
    
    exportShippingListBtn.addEventListener('click', exportShippingList);
    writeBackDwgBtn.addEventListener('click', writeBackToDwg);
    
    closeMessageBtn.addEventListener('click', hideMessage);
    
    // 搜尋框即時篩選
    partNumberFilter.addEventListener('input', debounce(applyFilters, 300));
    versionFilter.addEventListener('change', applyFilters);
    stockStatusFilter.addEventListener('change', applyFilters);
}

// 從localStorage載入資料
function loadDataFromStorage() {
    try {
        const storedPickedData = localStorage.getItem('fs_picked_data');
        const storedInventoryData = localStorage.getItem('fs_inventory_data');
        
        if (storedPickedData) {
            searchResultData = JSON.parse(storedPickedData);
            console.log('載入搜尋結果資料:', searchResultData.length, '筆');
            
            // 除錯：檢查前3筆資料的單價
            console.log('搜尋結果前3筆資料:', searchResultData.slice(0, 3));
            const priceCount = searchResultData.filter(item => item.unitPrice && item.unitPrice !== '0' && item.unitPrice !== 0).length;
            console.log(`有單價的資料筆數: ${priceCount} / ${searchResultData.length}`);
        }
        
        if (storedInventoryData) {
            inventoryData = JSON.parse(storedInventoryData);
            console.log('載入庫存資料:', inventoryData.length, '筆');
        }
        
        if (searchResultData.length === 0) {
            showMessage('沒有找到搜尋結果資料，請先在主頁面進行搜尋', 'warning');
        }
        
    } catch (error) {
        console.error('載入資料錯誤:', error);
        showMessage('載入資料時發生錯誤', 'error');
    }
}

// 初始化介面
function initializeInterface() {
    populateVersionFilter();
    initializeDateInput();
    displayData();
}

// 初始化日期輸入框
function initializeDateInput() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    
    batchDateInput.value = `${year}-${month}-${day}`;
}

// 填充版本篩選器
function populateVersionFilter() {
    const versions = new Set(['all']);
    
    searchResultData.forEach(item => {
        if (item.version && item.version.trim() !== '') {
            versions.add(item.version);
        }
    });
    
    versionFilter.innerHTML = '';
    versions.forEach(version => {
        const option = document.createElement('option');
        option.value = version;
        option.textContent = version === 'all' ? '全部版本' : `版本 ${version}`;
        versionFilter.appendChild(option);
    });
}

// 顯示資料
function displayData() {
    // 直接使用搜尋結果資料
    currentDisplayData = [...searchResultData];
    
    // 套用篩選條件
    applyFilters();
}

// 套用篩選條件
function applyFilters() {
    const partFilter = partNumberFilter.value.toLowerCase().trim();
    const versionFilterValue = versionFilter.value;
    const stockStatusFilterValue = stockStatusFilter.value;
    
    let filteredData = currentDisplayData.filter(item => {
        // 料號篩選
        if (partFilter && !item.partNumber.toLowerCase().includes(partFilter)) {
            return false;
        }
        
        // 版本篩選
        if (versionFilterValue !== 'all' && item.version !== versionFilterValue) {
            return false;
        }
        
        // 庫存狀態篩選
        if (stockStatusFilterValue !== 'all') {
            const stockStatus = calculateStockStatus(item);
            const statusMap = {
                'sufficient': 'stock-sufficient',
                'insufficient': 'stock-insufficient', 
                'zero': 'stock-zero'
            };
            if (stockStatus.class !== statusMap[stockStatusFilterValue]) {
                return false;
            }
        }
        
        return true;
    });
    
    renderTable(filteredData);
    updateDisplayInfo(filteredData.length);
}

// 渲染表格
function renderTable(data) {
    dataTableBody.innerHTML = '';
    
    if (data.length === 0) {
        const row = document.createElement('tr');
        row.innerHTML = '<td colspan="10" style="text-align: center; padding: 40px; color: #95a5a6;">沒有符合條件的資料</td>';
        dataTableBody.appendChild(row);
        return;
    }
    
    data.forEach((item, index) => {
        const row = document.createElement('tr');
        const rowId = `row_${index}`;
        
        // 計算小計和生成單據編號
        const quantity = parseFloat(item.quantity) || 0;
        const unitPrice = parsePrice(item.unitPrice);
        const subtotal = quantity * unitPrice;
        const defaultDocumentNumber = item.documentNumber || generateDefaultDocumentNumber(index);
        
        row.innerHTML = `
            <td><input type="checkbox" class="row-checkbox" data-index="${index}" id="${rowId}"></td>
            <td>${item.micStartDate || ''}</td>
            <td>${item.micEndDate || ''}</td>
            <td>${item.partNumber || ''}</td>
            <td>${item.version || ''}</td>
            <td>${item.quantity || ''}</td>
            <td>${unitPrice.toLocaleString('zh-TW', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
            <td>${subtotal.toLocaleString('zh-TW', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
            <td>${item.poNumber || ''}</td>
            <td class="document-number-cell">
                <input type="text" class="document-number-input" data-index="${index}" 
                       value="${defaultDocumentNumber}" 
                       placeholder="20251018-01" 
                       pattern="\\d{8}-\\d{2}"
                       title="格式: YYYYMMDD-XX (例: 20251018-01)">
            </td>
        `;
        
        dataTableBody.appendChild(row);
        
        // 綁定複選框事件
        const checkbox = row.querySelector('.row-checkbox');
        checkbox.addEventListener('change', updateSelectedRows);
        
        // 綁定單據編號輸入框事件
        const documentInput = row.querySelector('.document-number-input');
        documentInput.addEventListener('change', function(e) {
            const index = parseInt(e.target.dataset.index);
            if (currentDisplayData[index]) {
                currentDisplayData[index].documentNumber = e.target.value;
                console.log(`更新第${index}項的單據編號為: ${e.target.value}`);
            }
        });
        
        // 輸入格式驗證
        documentInput.addEventListener('input', function(e) {
            const value = e.target.value;
            const pattern = /^\d{8}-\d{0,2}$/;
            
            if (value && !pattern.test(value) && value !== value.match(/^\d{0,8}-?\d{0,2}$/)?.[0]) {
                e.target.style.borderColor = '#e74c3c';
                e.target.title = '格式錯誤! 正確格式: YYYYMMDD-XX (例: 20251018-01)';
            } else {
                e.target.style.borderColor = '#ddd';
                e.target.title = '格式: YYYYMMDD-XX (例: 20251018-01)';
            }
        });
    });
    
    // 計算並顯示總計
    if (data.length > 0) {
        const totalQuantity = data.reduce((sum, item) => sum + (parseFloat(item.quantity) || 0), 0);
        const totalAmount = data.reduce((sum, item) => {
            const quantity = parseFloat(item.quantity) || 0;
            const unitPrice = parsePrice(item.unitPrice);
            return sum + (quantity * unitPrice);
        }, 0);
        
        const totalRow = document.createElement('tr');
        totalRow.style.backgroundColor = '#f8f9fa';
        totalRow.style.fontWeight = 'bold';
        totalRow.innerHTML = `
            <td colspan="5" style="text-align: right; font-weight: bold;">總計：</td>
            <td style="text-align: right; font-weight: bold;">${totalQuantity.toLocaleString('zh-TW')}</td>
            <td style="text-align: right;">-</td>
            <td style="text-align: right; font-weight: bold;">${totalAmount.toLocaleString('zh-TW', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
            <td colspan="2"></td>
        `;
        dataTableBody.appendChild(totalRow);
    }
}

// 計算庫存狀態
function calculateStockStatus(item) {
    const required = parseInt(item.quantity) || 0;
    const stock = parseInt(getInventoryQuantity(item)) || 0;
    
    if (stock === 0) {
        return { class: 'stock-zero', text: '無庫存' };
    } else if (stock >= required) {
        return { class: 'stock-sufficient', text: '庫存充足' };
    } else {
        return { class: 'stock-insufficient', text: '庫存不足' };
    }
}

// 獲取庫存數量（與主頁面相同的邏輯）
function getInventoryQuantity(item) {
    if (!inventoryData || inventoryData.length === 0) {
        return '無庫存資料';
    }
    
    const partNumber = item.partNumber;
    const version = item.version;
    
    // 獲取庫存表標題行
    const headers = inventoryData[0];
    
    // 尋找相關欄位索引
    let partNumberIndex = -1;
    let versionIndex = -1;
    let quantityIndex = -1;
    
    headers.forEach((header, index) => {
        const headerStr = String(header).toLowerCase().trim();
        
        // 料號欄位匹配
        if (headerStr.includes('料號') || headerStr.includes('part') || 
            headerStr.includes('item') || headerStr.includes('product')) {
            partNumberIndex = index;
        }
        // 版本欄位匹配
        else if (headerStr.includes('版本') || headerStr.includes('version') || 
                 headerStr.includes('rev') || headerStr.includes('型號')) {
            versionIndex = index;
        }
        // 庫存數量欄位匹配
        else if (headerStr.includes('庫存') || headerStr.includes('inventory') || 
                 headerStr.includes('stock') || headerStr.includes('現有量') ||
                 headerStr.includes('可用量')) {
            quantityIndex = index;
        }
    });
    
    if (partNumberIndex === -1 || quantityIndex === -1) {
        return '無法匹配';
    }
    
    // 搜尋匹配的庫存記錄
    for (let i = 1; i < inventoryData.length; i++) {
        const row = inventoryData[i];
        if (!row || row.length === 0) continue;
        
        const inventoryPartNumber = String(row[partNumberIndex] || '').trim();
        const inventoryVersion = versionIndex >= 0 ? String(row[versionIndex] || '').trim() : '';
        
        // 料號匹配
        if (inventoryPartNumber === String(partNumber).trim()) {
            // 如果有版本資料，也需要匹配版本
            if (version && versionIndex >= 0) {
                if (inventoryVersion === String(version).trim()) {
                    return row[quantityIndex] || '0';
                }
            } else {
                // 沒有版本資料或庫存表沒有版本欄位，只匹配料號
                return row[quantityIndex] || '0';
            }
        }
    }
    
    return '0';
}

// 更新選取行數
function updateSelectedRows() {
    const checkboxes = document.querySelectorAll('.row-checkbox');
    selectedRows.clear();
    
    checkboxes.forEach(checkbox => {
        if (checkbox.checked) {
            selectedRows.add(parseInt(checkbox.dataset.index));
        }
    });
    
    updateSelectedInfo();
    updateSelectAllCheckbox();
}

// 更新選取資訊
function updateSelectedInfo() {
    document.getElementById('selectedCount').textContent = `已選取 ${selectedRows.size} 筆`;
}

// 更新全選複選框狀態
function updateSelectAllCheckbox() {
    const checkboxes = document.querySelectorAll('.row-checkbox');
    const checkedCount = selectedRows.size;
    
    if (checkedCount === 0) {
        selectAllCheckbox.indeterminate = false;
        selectAllCheckbox.checked = false;
    } else if (checkedCount === checkboxes.length) {
        selectAllCheckbox.indeterminate = false;
        selectAllCheckbox.checked = true;
    } else {
        selectAllCheckbox.indeterminate = true;
    }
}

// 全選/取消全選
function toggleSelectAll() {
    const checkboxes = document.querySelectorAll('.row-checkbox');
    const isChecked = selectAllCheckbox.checked;
    
    checkboxes.forEach(checkbox => {
        checkbox.checked = isChecked;
    });
    
    updateSelectedRows();
}

// 清除篩選條件
function clearFilters() {
    partNumberFilter.value = '';
    versionFilter.value = 'all';
    stockStatusFilter.value = 'all';
    applyFilters();
}

// 批量設定日期
function applyBatchDate() {
    const selectedDate = batchDateInput.value;
    if (!selectedDate) {
        alert('請選擇日期');
        return;
    }
    
    // 轉換日期格式 YYYY-MM-DD 到 YYYYMMDD
    const dateStr = selectedDate.replace(/-/g, '');
    
    if (!/^\d{8}$/.test(dateStr)) {
        alert('日期格式錯誤');
        return;
    }
    
    const documentInputs = document.querySelectorAll('.document-number-input');
    let updatedCount = 0;
    
    documentInputs.forEach((input, index) => {
        const currentValue = input.value;
        // 提取現有的流水號部分（如果有的話）
        const serialMatch = currentValue.match(/-(\d{2})$/);
        const serialNumber = serialMatch ? serialMatch[1] : String(index + 1).padStart(2, '0');
        
        // 設定新的單據編號
        const newValue = `${dateStr}-${serialNumber}`;
        input.value = newValue;
        
        // 更新資料
        const dataIndex = parseInt(input.dataset.index);
        if (currentDisplayData[dataIndex]) {
            currentDisplayData[dataIndex].documentNumber = newValue;
            updatedCount++;
        }
        
        // 觸發輸入驗證
        input.dispatchEvent(new Event('input'));
    });
    
    showMessage(`成功更新 ${updatedCount} 筆單據編號的日期為 ${dateStr}`, 'success');
}

// 更新顯示資訊
function updateDisplayInfo(count) {
    document.getElementById('displayCount').textContent = `顯示 ${count} 筆資料`;
}

// 查看項目詳細資訊


// 返回主頁面
function goBackToMain() {
    if (confirm('確定要返回主頁面嗎？未儲存的變更將會遺失。')) {
        window.location.href = 'fs-picking.html';
    }
}

// 重新整理資料
function refreshData() {
    selectedRows.clear();
    loadDataFromStorage();
    initializeInterface();
    showMessage('資料已重新載入', 'success');
}

// 顯示訊息
function showMessage(text, type = 'info') {
    messageText.textContent = text;
    messageArea.className = `message-area ${type}`;
    messageArea.style.display = 'flex';
    
    // 自動隱藏訊息
    setTimeout(() => {
        hideMessage();
    }, 5000);
}

// 隱藏訊息
function hideMessage() {
    messageArea.style.display = 'none';
}

// 防抖函數
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// 解析價格值（移除貨幣符號和逗號）
function parsePrice(priceStr) {
    if (!priceStr) return 0;
    
    // 轉換為字串並移除貨幣符號、逗號、空格
    const cleanStr = String(priceStr)
        .replace(/[$￥€£¥,\s]/g, '') // 移除常見貨幣符號和逗號
        .trim();
    
    const parsed = parseFloat(cleanStr);
    return isNaN(parsed) ? 0 : parsed;
}

// 生成單據編號前綴 (當天日期)
function generateDocumentPrefix() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    
    return `${year}${month}${day}`;
}

// 生成完整的預設單據編號
function generateDefaultDocumentNumber(index) {
    const prefix = generateDocumentPrefix();
    const serialNumber = String(index + 1).padStart(2, '0');
    return `${prefix}-${serialNumber}`;
}
function updatePricesFromUploadedData(dwgData) {
    let updatedCount = 0;
    
    console.log('開始配對DWG資料與撊貨資料...');
    console.log('DWG資料筆數:', dwgData.length);
    console.log('撊貨資料筆數:', currentDisplayData.length);
    
    // 遍歷每筆撊貨資料
    currentDisplayData.forEach((pickingItem, pickingIndex) => {
        // 在DWG資料中尋找匹配的項目
        const matchedDwgItem = dwgData.find(dwgItem => {
            // 配對條件：料號、版本、PO單號都相同（忽略大小寫和空格）
            const partNumberMatch = String(pickingItem.partNumber || '').trim().toLowerCase() === 
                                   String(dwgItem.partNumber || '').trim().toLowerCase();
            const versionMatch = String(pickingItem.version || '').trim().toLowerCase() === 
                                String(dwgItem.version || '').trim().toLowerCase();
            
            // PO單號可能只需要比較主要部分（移除 Rev. 等後綴）
            const pickingPO = String(pickingItem.poNumber || '').trim().split(' ')[0];
            const dwgPO = String(dwgItem.poNumber || '').trim().split(' ')[0];
            const poNumberMatch = pickingPO.toLowerCase() === dwgPO.toLowerCase();
            
            return partNumberMatch && versionMatch && poNumberMatch;
        });
        
        if (matchedDwgItem && matchedDwgItem.unitPrice) {
            // 找到匹配項目，更新單價
            const oldPrice = pickingItem.unitPrice || '0';
            pickingItem.unitPrice = String(matchedDwgItem.unitPrice);
            
            console.log(`配對成功 - 料號: ${pickingItem.partNumber}, 版本: ${pickingItem.version}, PO: ${pickingItem.poNumber}`);
            console.log(`單價更新: ${oldPrice} → ${pickingItem.unitPrice}`);
            
            updatedCount++;
        }
    });
    
    // 同時更新原始資料
    if (searchResultData && searchResultData.length > 0) {
        searchResultData.forEach((pickingItem, pickingIndex) => {
            const matchedDwgItem = dwgData.find(dwgItem => {
                const partNumberMatch = String(pickingItem.partNumber || '').trim().toLowerCase() === 
                                       String(dwgItem.partNumber || '').trim().toLowerCase();
                const versionMatch = String(pickingItem.version || '').trim().toLowerCase() === 
                                    String(dwgItem.version || '').trim().toLowerCase();
                
                const pickingPO = String(pickingItem.poNumber || '').trim().split(' ')[0];
                const dwgPO = String(dwgItem.poNumber || '').trim().split(' ')[0];
                const poNumberMatch = pickingPO.toLowerCase() === dwgPO.toLowerCase();
                
                return partNumberMatch && versionMatch && poNumberMatch;
            });
            
            if (matchedDwgItem && matchedDwgItem.unitPrice) {
                pickingItem.unitPrice = String(matchedDwgItem.unitPrice);
            }
        });
    }
    
    console.log(`配對完成，共更新了 ${updatedCount} 筆資料的單價`);
    return updatedCount;
}



// 批量回寫DWG
function batchWriteDwg() {
    // 獲取所有勾選的項目
    const selectedItems = getSelectedItems();
    
    if (selectedItems.length === 0) {
        alert('請先勾選要回寫DWG的項目');
        return;
    }
    
    try {
        // 從localStorage獲取原始DWG資料
        const storedDwgData = localStorage.getItem('fs_dwg_data');
        if (!storedDwgData) {
            alert('找不到原始DWG檔案資料，請先在主頁面上傳DWG檔案');
            return;
        }
        
        const originalDwgData = JSON.parse(storedDwgData);
        console.log('原始DWG資料:', originalDwgData);
        
        // 準備回寫資料
        const writeBackData = [];
        
        selectedItems.forEach(item => {
            // 取得單據編號
            const documentInput = document.querySelector(`input.document-number-input[data-index="${item.originalIndex}"]`);
            const documentNumber = documentInput ? documentInput.value : generateDefaultDocumentNumber(item.originalIndex);
            
            // 檢查必要欄位
            if (!item.partNumber) {
                console.warn(`跳過沒有料號的項目:`, item);
                return;
            }
            
            // 準備回寫的資料行 (按照DWG格式)
            const dwgRow = [
                new Date().toISOString().split('T')[0].replace(/-/g, ''), // A欄：訂購日期
                item.partNumber || '',          // B欄：料號
                item.version || '',             // C欄：版本
                '',                             // D欄：中文識別（空白）
                '',                             // E欄：訂單總量（空白，因為這是出貨數量）
                '',                             // F欄：單價（空白）
                '',                             // G欄：總金額（空白）
                item.poNumber || '',            // H欄：PO單號
                '',                             // I欄：訂購人（空白）
                '',                             // J欄：首交日期（空白）
                documentNumber,                 // K欄：出貨單號編號
                item.quantity || 0,             // L欄：出貨數量
                ''                              // M欄：未出貨數量（空白）
            ];
            
            writeBackData.push(dwgRow);
        });
        
        if (writeBackData.length === 0) {
            alert('沒有有效的資料可以回寫');
            return;
        }
        
        // 建立完整的DWG資料（原始資料 + 回寫資料）
        const updatedDwgData = [...originalDwgData, ...writeBackData];
        
        // 準備CSV內容
        const csvRows = updatedDwgData.map(row => 
            row.map(cell => {
                const cellStr = String(cell || '');
                return cellStr.includes(',') ? `"${cellStr}"` : cellStr;
            }).join(',')
        );
        
        const csvContent = csvRows.join('\n');
        
        // 下載更新後的DWG檔案
        const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        
        const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');
        link.setAttribute('download', `DWG_更新_${timestamp}.xlsx`);
        
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        showMessage(`成功回寫 ${selectedItems.length} 筆資料到DWG檔案`, 'success');
        
    } catch (error) {
        console.error('批量回寫DWG失敗:', error);
        showMessage('批量回寫DWG失敗: ' + error.message, 'error');
    }
}

// 批量匯出出貨單
function batchExportShipping() {
    const selectedItems = getSelectedItems();
    
    if (selectedItems.length === 0) {
        alert('請先勾選要匯出出貨單的項目');
        return;
    }
    
    try {
        const shippingData = [];
        
        selectedItems.forEach(item => {
            // 取得單據編號
            const documentInput = document.querySelector(`input.document-number-input[data-index="${item.originalIndex}"]`);
            const documentNumber = documentInput ? documentInput.value : generateDefaultDocumentNumber(item.originalIndex);
            
            // 計算金額
            const quantity = parseFloat(item.quantity) || 0;
            const unitPrice = parsePrice(item.unitPrice);
            const subtotal = quantity * unitPrice;
            
            shippingData.push({
                單據編號: documentNumber,
                出貨日期: new Date().toLocaleDateString('zh-TW'),
                料號: item.partNumber || '',
                版本: item.version || '',
                出貨數量: quantity,
                單價: unitPrice,
                小計: subtotal,
                PO單號: item.poNumber || '',
                MIC需求起日: item.micStartDate || '',
                MIC需求訖日: item.micEndDate || ''
            });
        });
        
        // 建立CSV內容
        const csvHeader = Object.keys(shippingData[0]).join(',');
        const csvRows = shippingData.map(row => 
            Object.values(row).map(value => 
                typeof value === 'string' && value.includes(',') ? `"${value}"` : value
            ).join(',')
        );
        const csvContent = csvHeader + '\n' + csvRows.join('\n');
        
        // 下載CSV檔案
        const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        
        const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        link.setAttribute('download', `批量出貨單_${timestamp}.csv`);
        
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        showMessage(`成功匯出 ${selectedItems.length} 筆出貨單`, 'success');
        
    } catch (error) {
        console.error('批量匯出失敗:', error);
        showMessage('批量匯出失敗: ' + error.message, 'error');
    }
}

// 獲取勾選的項目
function getSelectedItems() {
    const selectedItems = [];
    const checkboxes = document.querySelectorAll('.row-checkbox:checked');
    
    checkboxes.forEach(checkbox => {
        const index = parseInt(checkbox.dataset.index);
        const item = currentDisplayData[index];
        if (item) {
            selectedItems.push({
                ...item,
                originalIndex: index
            });
        }
    });
    
    return selectedItems;
}

// 匯出出貨單 (按照慶流機械格式)
function exportShippingList() {
    // 檢查是否有資料
    if (!currentDisplayData || currentDisplayData.length === 0) {
        alert('沒有資料可以匯出');
        return;
    }
    
    // 取得勾選的項目
    const selectedItems = getSelectedItems();
    if (selectedItems.length === 0) {
        alert('請先勾選要匯出的項目');
        return;
    }
    
    try {
        // 取得勾選的資料來匯出
        const itemsToExport = selectedItems;
        
        // 從第一筆資料取得單據編號，如果沒有則生成一個預設的
        let documentNumber = '';
        if (itemsToExport.length > 0 && itemsToExport[0].documentNumber) {
            documentNumber = itemsToExport[0].documentNumber;
        } else {
            // 生成預設單據編號
            documentNumber = generateDefaultDocumentNumber();
        }
        
        // 今日日期用於檔案名稱
        const today = new Date();
        const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
        const filename = `慶流機械_出貨單_${dateStr}.xlsx`;
        
        let workbook;
        let existingFile = false;
        
        // 嘗試從localStorage讀取今日已存在的工作簿
        const storageKey = `shipping_workbook_${dateStr}`;
        const existingWorkbookData = localStorage.getItem(storageKey);
        
        if (existingWorkbookData) {
            try {
                // 解析已存在的工作簿資料
                const workbookBinary = atob(existingWorkbookData);
                workbook = XLSX.read(workbookBinary, { type: 'binary' });
                existingFile = true;
            } catch (e) {
                console.log('無法讀取已存在的工作簿，建立新的');
                workbook = XLSX.utils.book_new();
            }
        } else {
            workbook = XLSX.utils.book_new();
        }
        
        // 建立新的工作表資料
        const wsData = [];
        
        // 標題和公司資訊 (前4行)
        wsData.push(['', '', '', '出', '貨', '單', '', '']);
        wsData.push(['慶流機械有限公司', '', '', '', '', '', '客戶代號', 'FS']);
        wsData.push(['TEL：(07)375-6043', '', '', '', '', '', '出貨日期', today.toLocaleDateString('zh-TW')]);
        wsData.push(['FAX：(07)373-2742', '', '', '', '', '', '單據編號', documentNumber]);
        
        // 表頭 (第5行)
        wsData.push(['NO.', '品名', '', '數量', '單價', '小計', '備註', '']);
        
        // 明細資料
        let totalAmount = 0;
        itemsToExport.forEach((item, index) => {
            const quantity = parseFloat(item.quantity) || 0;
            const unitPrice = parsePrice(item.unitPrice);
            const subtotal = quantity * unitPrice;
            totalAmount += subtotal;
            
            // 品名組合：料號 + 版本 (如果有版本的話)
            const productName = item.version ? `${item.partNumber} Ver.${item.version}` : item.partNumber;
            
            wsData.push([
                String(index + 1).padStart(2, '0'), // NO. (01, 02, 03...)
                productName || '', // 品名
                '', // 空欄
                quantity, // 數量
                unitPrice, // 單價
                subtotal, // 小計
                item.poNumber ? `PO:${item.poNumber}` : '', // 備註 (PO單號)
                '' // 空欄
            ]);
        });
        
        // 填充空行到第17行
        const currentRowCount = wsData.length;
        const targetRowCount = 17;
        for (let i = currentRowCount; i < targetRowCount; i++) {
            wsData.push(['', '', '', '', '', '', '', '']);
        }
        
        // 合計行 (第17行)
        wsData.push(['合計', '', '', '', '', totalAmount, '', '']);
        
        // 打單者資訊 (第18行)
        wsData.push(['打單', 'Liya', '', '', '', '', '簽收', '']);
        
        // 建立工作表
        const worksheet = XLSX.utils.aoa_to_sheet(wsData);
        
        // 設定欄寬
        worksheet['!cols'] = [
            { width: 8 },   // NO.
            { width: 20 },  // 品名
            { width: 5 },   // 空欄
            { width: 10 },  // 數量
            { width: 12 },  // 單價
            { width: 12 },  // 小計
            { width: 15 },  // 備註
            { width: 5 }    // 空欄
        ];
        
        // 設定行高
        worksheet['!rows'] = [];
        for (let i = 0; i < wsData.length; i++) {
            worksheet['!rows'][i] = { hpt: 20 }; // 設定行高為20
        }
        
        // 合併儲存格 - 標題 "出貨單"
        worksheet['!merges'] = [
            { s: { r: 0, c: 3 }, e: { r: 0, c: 5 } } // 合併 D1:F1 為 "出貨單"
        ];
        
        // 設定儲存格樣式和數字格式
        for (let row = 5; row <= targetRowCount; row++) { // 明細資料行
            // 數量欄位 (D欄)
            const quantityCell = XLSX.utils.encode_cell({ r: row, c: 3 });
            if (worksheet[quantityCell]) {
                worksheet[quantityCell].t = 'n'; // 設為數字類型
            }
            
            // 單價欄位 (E欄)
            const priceCell = XLSX.utils.encode_cell({ r: row, c: 4 });
            if (worksheet[priceCell]) {
                worksheet[priceCell].t = 'n'; // 設為數字類型
                worksheet[priceCell].z = '#,##0.00'; // 設定數字格式
            }
            
            // 小計欄位 (F欄)
            const subtotalCell = XLSX.utils.encode_cell({ r: row, c: 5 });
            if (worksheet[subtotalCell]) {
                worksheet[subtotalCell].t = 'n'; // 設為數字類型
                worksheet[subtotalCell].z = '#,##0.00'; // 設定數字格式
            }
        }
        
        // 合計金額格式
        const totalCell = XLSX.utils.encode_cell({ r: 17, c: 5 });
        if (worksheet[totalCell]) {
            worksheet[totalCell].t = 'n';
            worksheet[totalCell].z = '#,##0.00';
        }
        
        // 使用單據編號作為工作表名稱，限制長度並移除無效字元
        const sheetName = documentNumber.replace(/[\\\/\[\]:*?]/g, '_').substring(0, 31);
        
        // 如果工作表已存在，先刪除
        if (workbook.Sheets[sheetName]) {
            delete workbook.Sheets[sheetName];
            const sheetIndex = workbook.SheetNames.indexOf(sheetName);
            if (sheetIndex > -1) {
                workbook.SheetNames.splice(sheetIndex, 1);
            }
        }
        
        // 添加新的工作表到工作簿
        XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
        
        // 將工作簿資料存到localStorage (供下次append使用)
        const workbookBinary = XLSX.write(workbook, { type: 'binary', bookType: 'xlsx' });
        localStorage.setItem(storageKey, btoa(workbookBinary));
        
        // 匯出Excel檔案
        XLSX.writeFile(workbook, filename);
        
        const message = existingFile 
            ? `出貨單已新增到今日檔案 (單據編號: ${documentNumber}, 共 ${itemsToExport.length} 筆勾選產品)`
            : `Excel出貨單已建立 (單據編號: ${documentNumber}, 共 ${itemsToExport.length} 筆勾選產品)`;
        
        showMessage(message, 'success');
        
    } catch (error) {
        console.error('匯出Excel出貨單失敗:', error);
        showMessage('匯出Excel出貨單失敗: ' + error.message, 'error');
    }
}

// 回寫DWG功能
function writeBackToDwg() {
    // 檢查是否有資料
    if (!currentDisplayData || currentDisplayData.length === 0) {
        alert('沒有資料可以回寫');
        return;
    }
    
    // 取得勾選的項目
    const selectedItems = getSelectedItems();
    if (selectedItems.length === 0) {
        alert('請先勾選要回寫的項目');
        return;
    }
    
    // 檢查是否有DWG資料 (使用正確的localStorage key)
    const dwgData = localStorage.getItem('fs_dwg_data');
    if (!dwgData) {
        alert('請先在主頁面上傳DWG檔案');
        return;
    }
    
    try {
        const parsedDwgData = JSON.parse(dwgData);
        const itemsToWriteBack = selectedItems;
        let addedCount = 0;
        
        // 檢查原始DWG資料格式
        console.log('原始DWG資料格式:', parsedDwgData);
        console.log('DWG資料類型:', Array.isArray(parsedDwgData));
        
        // 複製原始DWG資料，確保格式正確
        let newDwgData = [];
        if (Array.isArray(parsedDwgData)) {
            newDwgData = parsedDwgData.map(row => {
                // 確保每一行都是陣列
                if (Array.isArray(row)) {
                    return [...row]; // 複製陣列
                } else {
                    console.warn('DWG中發現非陣列行:', row);
                    return new Array(13).fill(''); // 建立空白行
                }
            });
        } else {
            console.warn('DWG資料不是陣列格式，建立新的空陣列');
            newDwgData = [];
        }
        
        // 遍歷要回寫的資料，在空白行中新增
        itemsToWriteBack.forEach(item => {
            // 建立新的一行資料
            const newRow = new Array(20).fill(''); // 建立20個空白欄位的陣列
            
            // 填入對應的欄位資料
            // A欄 (索引0): 訂購日期
            newRow[0] = new Date().toISOString().slice(0, 10).replace(/-/g, '/');
            
            // B欄 (索引1): 料號
            newRow[1] = item.partNumber || '';
            
            // C欄 (索引2): 版本
            newRow[2] = item.version || '';
            
            // D欄 (索引3): 中文識別 (空白)
            newRow[3] = '';
            
            // E欄 (索引4): 訂單總量 (空白)
            newRow[4] = '';
            
            // F欄 (索引5): 單價 (寫入單價)
            newRow[5] = parseFloat(item.unitPrice) || '';
            
            // G欄 (索引6): 總金額 (空白)
            newRow[6] = '';
            
            // H欄 (索引7): PO單號
            newRow[7] = item.poNumber || '';
            
            // I欄 (索引8): 訂購人 (空白)
            newRow[8] = '';
            
            // J欄 (索引9): 首交日期 (空白)
            newRow[9] = '';
            
            // K欄 (索引10): 單據編號
            newRow[10] = item.documentNumber || '';
            
            // L欄 (索引11): 出貨數量
            newRow[11] = parseFloat(item.quantity) || 0;
            
            // M欄 (索引12): 未出數量 (空白)
            newRow[12] = '';
            
            // 將新行加入到DWG資料中
            newDwgData.push(newRow);
            addedCount++;
            
            console.log(`已新增料號 ${item.partNumber} 到新DWG檔案`);
        });
        
        // 建立新的Excel工作簿
        const workbook = XLSX.utils.book_new();
        
        // 建立工作表資料 - 確保是二維陣列格式
        const wsData = [];
        
        // 添加標題行 (第一行 - A1開始)
        wsData.push([
            '訂購日期', '料號', '版本', '中文識別', '訂單總量', 
            '單價', '總金額', 'PO單號', '訂購人', '首交日期', 
            '單據編號', '出貨數量', '未出數量'
        ]);
        
        // 添加原始DWG資料 (如果有的話，從A2開始)
        // 只添加原始資料，不重複添加標題
        if (Array.isArray(parsedDwgData) && parsedDwgData.length > 0) {
            // 檢查第一行是否為標題行，如果是則跳過
            const startIndex = (parsedDwgData[0] && 
                               typeof parsedDwgData[0][0] === 'string' && 
                               parsedDwgData[0][0].includes('訂購日期')) ? 1 : 0;
            
            for (let i = startIndex; i < parsedDwgData.length; i++) {
                const row = parsedDwgData[i];
                if (Array.isArray(row)) {
                    const formattedRow = [...row];
                    while (formattedRow.length < 13) {
                        formattedRow.push('');
                    }
                    wsData.push(formattedRow.slice(0, 13));
                }
            }
        }
        
        // 添加新增的撿貨資料 (繼續從下一行開始)
        itemsToWriteBack.forEach(item => {
            const newRow = new Array(13).fill('');
            
            // 填入資料
            newRow[0] = new Date().toISOString().slice(0, 10).replace(/-/g, '/'); // A欄: 訂購日期
            newRow[1] = item.partNumber || '';                                    // B欄: 料號
            newRow[2] = item.version || '';                                       // C欄: 版本
            newRow[3] = '';                                                       // D欄: 中文識別 (空白)
            newRow[4] = '';                                                       // E欄: 訂單總量 (空白)
            newRow[5] = parseFloat(item.unitPrice) || '';                         // F欄: 單價
            newRow[6] = '';                                                       // G欄: 總金額 (空白)
            newRow[7] = item.poNumber || '';                                      // H欄: PO單號
            newRow[8] = '';                                                       // I欄: 訂購人 (空白)
            newRow[9] = '';                                                       // J欄: 首交日期 (空白)
            newRow[10] = item.documentNumber || '';                               // K欄: 單據編號
            newRow[11] = parseFloat(item.quantity) || 0;                          // L欄: 出貨數量
            newRow[12] = '';                                                      // M欄: 未出數量 (空白)
            
            wsData.push(newRow);
        });
        
        // 建立工作表
        console.log('準備建立工作表，資料格式:', wsData);
        console.log('wsData是否為陣列:', Array.isArray(wsData));
        console.log('wsData長度:', wsData.length);
        
        // 檢查每一行的格式
        wsData.forEach((row, index) => {
            if (!Array.isArray(row)) {
                console.error(`第${index}行不是陣列:`, row);
            }
        });
        
        const worksheet = XLSX.utils.aoa_to_sheet(wsData);
        
        // 設定欄寬
        worksheet['!cols'] = [
            { width: 12 },  // 訂購日期
            { width: 15 },  // 料號
            { width: 8 },   // 版本
            { width: 12 },  // 中文識別
            { width: 10 },  // 訂單總量
            { width: 10 },  // 單價
            { width: 12 },  // 總金額
            { width: 15 },  // PO單號
            { width: 10 },  // 訂購人
            { width: 12 },  // 首交日期
            { width: 15 },  // 單據編號
            { width: 10 },  // 出貨數量
            { width: 10 }   // 未出數量
        ];
        
        // 設定數字格式
        for (let row = 1; row < wsData.length; row++) {
            // 單價 (F欄) - 添加貨幣符號，不使用千分位和小數點格式
            const priceCell = XLSX.utils.encode_cell({ r: row, c: 5 });
            if (worksheet[priceCell] && worksheet[priceCell].v !== '') {
                // 將數值轉換為帶貨幣符號的文字格式
                const priceValue = parseFloat(worksheet[priceCell].v) || 0;
                worksheet[priceCell].v = `$${priceValue}`;
                worksheet[priceCell].t = 's'; // 設為文字類型
            }
            
            // 出貨數量 (L欄)
            const shipQuantityCell = XLSX.utils.encode_cell({ r: row, c: 11 });
            if (worksheet[shipQuantityCell]) {
                worksheet[shipQuantityCell].t = 'n';
            }
        }
        
        // 添加工作表到工作簿
        XLSX.utils.book_append_sheet(workbook, worksheet, 'DWG資料');
        
        // 生成檔案名稱
        const today = new Date();
        const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
        const filename = `${dateStr}-DWG.xlsx`;
        
        // 匯出Excel檔案
        XLSX.writeFile(workbook, filename);
        
        // 同時更新localStorage中的資料
        localStorage.setItem('fs_dwg_data', JSON.stringify(newDwgData));
        
        if (addedCount > 0) {
            showMessage(`成功新增 ${addedCount} 筆勾選項目並產生新的DWG檔案: ${filename}`, 'success');
        } else {
            showMessage('沒有勾選的資料可以新增', 'warning');
        }
        
    } catch (error) {
        console.error('回寫DWG失敗:', error);
        showMessage('回寫DWG失敗: ' + error.message, 'error');
    }
}
