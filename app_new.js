// 全局變數
let excelData = [];
let allResults = [];
let selectedItems = [];
let originalData = [];

// DOM 元素
const excelFileInput = document.getElementById('excelFile');
const startDateInput = document.getElementById('startDate');
const endDateInput = document.getElementById('endDate');
const partNumberFilter = document.getElementById('partNumberFilter');
const poNumberFilter = document.getElementById('poNumberFilter');
const dateSearchBtn = document.getElementById('dateSearchBtn');
const applyFiltersBtn = document.getElementById('applyFiltersBtn');
const clearSearchBtn = document.getElementById('clearSearchBtn');
const searchResultsBody = document.getElementById('searchResultsBody');
const selectedItemsBody = document.getElementById('selectedItemsBody');

// 導航相關元素
const inventoryTab = document.getElementById('inventoryTab');
const shippingTab = document.getElementById('shippingTab');
const statementTab = document.getElementById('statementTab');
const inventoryPage = document.getElementById('inventoryPage');
const shippingPage = document.getElementById('shippingPage');
const statementPage = document.getElementById('statementPage');

// 狀態和訊息元素
const statusInfo = document.getElementById('statusInfo');
const totalRecords = document.getElementById('totalRecords');
const validRecords = document.getElementById('validRecords');
const errorRecords = document.getElementById('errorRecords');
const uniqueParts = document.getElementById('uniqueParts');
const errorLog = document.getElementById('errorLog');
const successLog = document.getElementById('successLog');

// 區域顯示元素
const searchSection = document.getElementById('searchSection');
const resultsSection = document.getElementById('resultsSection');
const selectedSection = document.getElementById('selectedSection');
const resultCount = document.getElementById('resultCount');
const selectedCount = document.getElementById('selectedCount');

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    setupNavigationTabs();
    setupFileUpload();
    setupEventListeners();
    initializeDragAndDrop();
});

// 設定導航選單
function setupNavigationTabs() {
    inventoryTab.addEventListener('click', () => switchTab('inventory'));
    shippingTab.addEventListener('click', () => switchTab('shipping'));
    statementTab.addEventListener('click', () => switchTab('statement'));
}

// 切換分頁
function switchTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.page-content').forEach(page => page.classList.remove('active'));
    
    switch(tabName) {
        case 'inventory':
            inventoryTab.classList.add('active');
            inventoryPage.classList.add('active');
            break;
        case 'shipping':
            shippingTab.classList.add('active');
            shippingPage.classList.add('active');
            break;
        case 'statement':
            statementTab.classList.add('active');
            statementPage.classList.add('active');
            break;
    }
}

// 設定檔案上傳
function setupFileUpload() {
    excelFileInput.addEventListener('change', handleFileUpload);
}

// 設定事件監聽器
function setupEventListeners() {
    if (dateSearchBtn) dateSearchBtn.addEventListener('click', searchByDateRange);
    if (applyFiltersBtn) applyFiltersBtn.addEventListener('click', applyAdditionalFilters);
    if (clearSearchBtn) clearSearchBtn.addEventListener('click', clearAllFilters);
    
    // 按鈕事件
    const selectAllBtn = document.getElementById('selectAllBtn');
    const clearSelectedBtn = document.getElementById('clearSelectedBtn');
    const exportResultsBtn = document.getElementById('exportResultsBtn');
    const exportSelectedBtn = document.getElementById('exportSelectedBtn');
    
    if (selectAllBtn) selectAllBtn.addEventListener('click', selectAllResults);
    if (clearSelectedBtn) clearSelectedBtn.addEventListener('click', clearSelectedItems);
    if (exportResultsBtn) exportResultsBtn.addEventListener('click', exportSearchResults);
    if (exportSelectedBtn) exportSelectedBtn.addEventListener('click', exportSelectedItems);
}

// 初始化拖拽功能
function initializeDragAndDrop() {
    const uploadArea = document.getElementById('uploadArea');
    if (!uploadArea) return;
    
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('dragover');
    });

    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('dragover');
    });

    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('dragover');
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleFileUpload({ target: { files } });
        }
    });
}

// 處理檔案上傳
function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    const fileName = file.name;
    const fileExtension = fileName.split('.').pop().toLowerCase();

    if (!['xlsx', 'xls', 'csv'].includes(fileExtension)) {
        showError('不支援的檔案格式，請上傳 .xlsx, .xls 或 .csv 檔案');
        return;
    }

    showSuccess(`正在讀取檔案: ${fileName}`);
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            parseExcelData(e.target.result, fileExtension);
        } catch (error) {
            showError(`檔案讀取錯誤: ${error.message}`);
        }
    };

    if (fileExtension === 'csv') {
        reader.readAsText(file);
    } else {
        reader.readAsArrayBuffer(file);
    }
}

// 解析Excel資料
function parseExcelData(data, fileExtension) {
    try {
        if (fileExtension === 'csv') {
            // 處理CSV檔案
            const lines = data.split('\n');
            const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
            excelData = [headers];
            
            for (let i = 1; i < lines.length; i++) {
                const line = lines[i].trim();
                if (!line) continue;
                const values = line.split(',').map(v => v.trim().replace(/"/g, ''));
                excelData.push(values);
            }
        } else {
            // 處理Excel檔案
            const workbook = XLSX.read(data, { type: 'array' });
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];
            excelData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        }

        if (excelData.length < 2) {
            showError('檔案中沒有找到有效資料');
            return;
        }

        originalData = [...excelData];
        analyzeExcelStructure();
        updateStatistics();
        showSearchInterface();
        showSuccess(`成功載入 ${excelData.length - 1} 筆資料`);

    } catch (error) {
        showError(`解析檔案時發生錯誤: ${error.message}`);
        console.error('解析錯誤:', error);
    }
}

// 分析Excel結構
function analyzeExcelStructure() {
    if (excelData.length === 0) return;
    
    const headers = excelData[0];
    console.log('Excel欄位:', headers);
    
    // 顯示欄位結構給用戶參考
    let structureInfo = '檢測到的欄位：\n';
    headers.forEach((header, index) => {
        structureInfo += `第${index + 1}欄: ${header}\n`;
    });
    console.log(structureInfo);
}

// 更新統計資訊
function updateStatistics() {
    if (excelData.length === 0) return;
    
    const dataRows = excelData.slice(1);
    let valid = 0;
    let errors = 0;
    const partNumbers = new Set();
    
    dataRows.forEach(row => {
        if (row && row.length > 0 && row.some(cell => cell !== null && cell !== undefined && cell !== '')) {
            valid++;
            // 假設第一欄是料號
            if (row[0]) {
                partNumbers.add(row[0]);
            }
        } else {
            errors++;
        }
    });

    if (totalRecords) totalRecords.textContent = dataRows.length;
    if (validRecords) validRecords.textContent = valid;
    if (errorRecords) errorRecords.textContent = errors;
    if (uniqueParts) uniqueParts.textContent = partNumbers.size;

    if (statusInfo) statusInfo.style.display = 'grid';
}

// 顯示搜尋介面
function showSearchInterface() {
    if (searchSection) searchSection.style.display = 'block';
}

// 按時間區間搜尋
function searchByDateRange() {
    if (excelData.length === 0) {
        showError('請先上傳Excel檔案');
        return;
    }
    
    const startDate = startDateInput.value;
    const endDate = endDateInput.value;
    
    if (!startDate || !endDate) {
        showError('請選擇開始日期和結束日期');
        return;
    }
    
    if (new Date(startDate) > new Date(endDate)) {
        showError('開始日期不能大於結束日期');
        return;
    }
    
    const results = searchExcelData(startDate, endDate);
    displaySearchResults(results);
}

// 搜尋Excel資料
function searchExcelData(startDate, endDate) {
    const results = [];
    
    if (excelData.length < 2) {
        console.warn('Excel檔案沒有足夠的資料');
        return results;
    }
    
    const headers = excelData[0];
    const fieldIndexes = findFieldIndexes(headers);
    
    console.log('欄位對應:', fieldIndexes);
    
    if (fieldIndexes.micStartDateIndex === -1) {
        showError('找不到日期相關欄位，請確認Excel檔案包含日期資訊');
        return results;
    }
    
    // 搜尋資料
    for (let i = 1; i < excelData.length; i++) {
        const row = excelData[i];
        if (!row || row.length === 0) continue;
        
        let micStartDate = '';
        if (fieldIndexes.micStartDateIndex >= 0 && row[fieldIndexes.micStartDateIndex]) {
            micStartDate = convertExcelDate(row[fieldIndexes.micStartDateIndex]);
        }
        
        if (micStartDate && isDateInRange(micStartDate, startDate, endDate)) {
            const result = {
                partNumber: row[fieldIndexes.partNumberIndex] || '',
                quantity: row[fieldIndexes.quantityIndex] || '',
                poNumber: row[fieldIndexes.poNumberIndex] || '',
                micStartDate: micStartDate,
                micEndDate: fieldIndexes.micEndDateIndex >= 0 ? convertExcelDate(row[fieldIndexes.micEndDateIndex]) : '',
                rowIndex: i
            };
            results.push(result);
        }
    }
    
    console.log(`搜尋完成，找到 ${results.length} 筆符合條件的資料`);
    allResults = results;
    return results;
}

// 尋找欄位索引
function findFieldIndexes(headers) {
    let partNumberIndex = -1;
    let quantityIndex = -1;
    let poNumberIndex = -1;
    let micStartDateIndex = -1;
    let micEndDateIndex = -1;
    
    headers.forEach((header, index) => {
        const headerStr = String(header).toLowerCase().trim();
        
        if (headerStr.includes('料號') || headerStr.includes('part') || 
            headerStr.includes('item') || headerStr.includes('產品編號') ||
            headerStr.includes('零件號') || headerStr.includes('料件編號')) {
            partNumberIndex = index;
        } 
        else if (headerStr.includes('數量') || headerStr.includes('qty') || 
                 headerStr.includes('quantity') || headerStr.includes('需求數量') ||
                 headerStr.includes('訂購數量')) {
            quantityIndex = index;
        } 
        else if (headerStr.includes('po') || headerStr.includes('單號') || 
                 headerStr.includes('訂單') || headerStr.includes('採購單') ||
                 headerStr.includes('purchase')) {
            poNumberIndex = index;
        } 
        else if ((headerStr.includes('mic') || headerStr.includes('需求')) && 
                 (headerStr.includes('起') || headerStr.includes('start') || 
                  headerStr.includes('開始') || headerStr.includes('from'))) {
            micStartDateIndex = index;
        } 
        else if ((headerStr.includes('mic') || headerStr.includes('需求')) && 
                 (headerStr.includes('訖') || headerStr.includes('end') || 
                  headerStr.includes('結束') || headerStr.includes('to'))) {
            micEndDateIndex = index;
        }
    });
    
    // 如果找不到MIC需求起日欄位，嘗試其他可能的日期欄位
    if (micStartDateIndex === -1) {
        headers.forEach((header, index) => {
            const headerStr = String(header).toLowerCase();
            if (headerStr.includes('日期') || headerStr.includes('date') ||
                headerStr.includes('時間') || headerStr.includes('交期')) {
                micStartDateIndex = index;
                console.log('使用替代日期欄位:', header);
            }
        });
    }
    
    return {
        partNumberIndex,
        quantityIndex,
        poNumberIndex,
        micStartDateIndex,
        micEndDateIndex
    };
}

// 轉換Excel日期格式
function convertExcelDate(excelDate) {
    if (!excelDate) return '';
    
    if (typeof excelDate === 'string') {
        // 處理各種字串日期格式
        const dateFormats = [
            /^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/,  // YYYY-MM-DD 或 YYYY/MM/DD
            /^\d{1,2}[-/]\d{1,2}[-/]\d{4}$/,  // MM-DD-YYYY 或 MM/DD/YYYY
            /^\d{4}\d{2}\d{2}$/,              // YYYYMMDD
        ];
        
        for (let format of dateFormats) {
            if (format.test(excelDate)) {
                const date = new Date(excelDate);
                if (!isNaN(date.getTime())) {
                    return date.toISOString().split('T')[0];
                }
            }
        }
        return excelDate;
    }
    
    if (typeof excelDate === 'number') {
        // Excel日期數字格式轉換
        const excelEpoch = new Date(1899, 11, 30);
        const date = new Date(excelEpoch.getTime() + (excelDate * 24 * 60 * 60 * 1000));
        return date.toISOString().split('T')[0];
    }
    
    return '';
}

// 檢查日期是否在範圍內
function isDateInRange(targetDate, startDate, endDate) {
    const target = new Date(targetDate);
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    return target >= start && target <= end;
}

// 套用額外篩選
function applyAdditionalFilters() {
    if (allResults.length === 0) {
        showError('請先執行時間區間搜尋');
        return;
    }
    
    const partFilter = partNumberFilter ? partNumberFilter.value.trim().toLowerCase() : '';
    const poFilter = poNumberFilter ? poNumberFilter.value.trim().toLowerCase() : '';
    
    let filteredResults = allResults;
    
    if (partFilter) {
        filteredResults = filteredResults.filter(item => 
            item.partNumber.toLowerCase().includes(partFilter)
        );
    }
    
    if (poFilter) {
        filteredResults = filteredResults.filter(item => 
            item.poNumber.toLowerCase().includes(poFilter)
        );
    }
    
    displaySearchResults(filteredResults);
    showSuccess(`篩選後顯示 ${filteredResults.length} 筆資料`);
}

// 顯示搜尋結果
function displaySearchResults(results) {
    if (!searchResultsBody) return;
    
    searchResultsBody.innerHTML = '';
    
    if (results.length === 0) {
        searchResultsBody.innerHTML = '<tr><td colspan="7">沒有找到符合條件的資料</td></tr>';
        if (resultsSection) resultsSection.style.display = 'block';
        if (resultCount) resultCount.textContent = '(0 筆)';
        return;
    }
    
    results.forEach((item, index) => {
        const isSelected = selectedItems.some(selected => 
            selected.partNumber === item.partNumber && 
            selected.poNumber === item.poNumber &&
            selected.micStartDate === item.micStartDate
        );
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td class="checkbox-cell">
                <input type="checkbox" ${isSelected ? 'checked' : ''} 
                       onchange="toggleItemSelection(${index}, this.checked)">
            </td>
            <td title="${item.partNumber}">${item.partNumber}</td>
            <td title="${item.quantity}">${item.quantity}</td>
            <td title="${item.poNumber}">${item.poNumber}</td>
            <td title="${item.micStartDate}">${item.micStartDate}</td>
            <td title="${item.micEndDate}">${item.micEndDate}</td>
            <td>
                <button class="select-btn" onclick="selectSingleItem(${index})" 
                        ${isSelected ? 'disabled' : ''}>
                    ${isSelected ? '已選擇' : '選擇'}
                </button>
            </td>
        `;
        searchResultsBody.appendChild(row);
    });
    
    if (resultsSection) resultsSection.style.display = 'block';
    if (resultCount) resultCount.textContent = `(${results.length} 筆)`;
}

// 切換項目選擇狀態
function toggleItemSelection(index, isChecked) {
    const currentResults = getCurrentDisplayResults();
    const item = currentResults[index];
    
    if (isChecked) {
        selectSingleItem(index);
    } else {
        removeFromSelected(item);
    }
}

// 選擇單一項目
function selectSingleItem(index) {
    const currentResults = getCurrentDisplayResults();
    const item = currentResults[index];
    
    const alreadySelected = selectedItems.some(selected => 
        selected.partNumber === item.partNumber && 
        selected.poNumber === item.poNumber &&
        selected.micStartDate === item.micStartDate
    );
    
    if (alreadySelected) {
        showError('此項目已經被選擇');
        return;
    }
    
    selectedItems.push(item);
    displaySelectedItems();
    
    // 重新顯示搜尋結果以更新按鈕狀態
    displaySearchResults(currentResults);
}

// 獲取當前顯示的結果
function getCurrentDisplayResults() {
    return allResults;
}

// 從選擇列表中移除項目
function removeFromSelected(item) {
    selectedItems = selectedItems.filter(selected => 
        !(selected.partNumber === item.partNumber && 
          selected.poNumber === item.poNumber &&
          selected.micStartDate === item.micStartDate)
    );
    displaySelectedItems();
    
    // 重新顯示搜尋結果以更新按鈕狀態
    const currentResults = getCurrentDisplayResults();
    displaySearchResults(currentResults);
}

// 選擇全部結果
function selectAllResults() {
    const currentResults = getCurrentDisplayResults();
    
    currentResults.forEach(item => {
        const alreadySelected = selectedItems.some(selected => 
            selected.partNumber === item.partNumber && 
            selected.poNumber === item.poNumber &&
            selected.micStartDate === item.micStartDate
        );
        
        if (!alreadySelected) {
            selectedItems.push(item);
        }
    });
    
    displaySelectedItems();
    displaySearchResults(currentResults);
    showSuccess(`已選擇 ${currentResults.length} 個項目`);
}

// 顯示已選擇的項目
function displaySelectedItems() {
    if (!selectedItemsBody) return;
    
    selectedItemsBody.innerHTML = '';
    
    if (selectedItems.length === 0) {
        selectedItemsBody.innerHTML = '<tr><td colspan="6">尚未選擇任何項目</td></tr>';
        if (selectedSection) selectedSection.style.display = 'none';
        return;
    }
    
    selectedItems.forEach((item, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td title="${item.partNumber}">${item.partNumber}</td>
            <td title="${item.quantity}">${item.quantity}</td>
            <td title="${item.poNumber}">${item.poNumber}</td>
            <td title="${item.micStartDate}">${item.micStartDate}</td>
            <td title="${item.micEndDate}">${item.micEndDate}</td>
            <td>
                <button class="remove-btn" onclick="removeSelectedItem(${index})">移除</button>
            </td>
        `;
        selectedItemsBody.appendChild(row);
    });
    
    if (selectedSection) selectedSection.style.display = 'block';
    if (selectedCount) selectedCount.textContent = `(${selectedItems.length} 筆)`;
}

// 移除選擇的項目
function removeSelectedItem(index) {
    selectedItems.splice(index, 1);
    displaySelectedItems();
    
    // 重新顯示搜尋結果以更新按鈕狀態
    const currentResults = getCurrentDisplayResults();
    if (currentResults.length > 0) {
        displaySearchResults(currentResults);
    }
}

// 清除所有選擇
function clearSelectedItems() {
    selectedItems = [];
    displaySelectedItems();
    
    // 重新顯示搜尋結果以更新按鈕狀態
    const currentResults = getCurrentDisplayResults();
    if (currentResults.length > 0) {
        displaySearchResults(currentResults);
    }
    
    showSuccess('已清除所有選擇');
}

// 清除所有篩選
function clearAllFilters() {
    if (startDateInput) startDateInput.value = '';
    if (endDateInput) endDateInput.value = '';
    if (partNumberFilter) partNumberFilter.value = '';
    if (poNumberFilter) poNumberFilter.value = '';
    
    if (searchResultsBody) searchResultsBody.innerHTML = '';
    if (resultsSection) resultsSection.style.display = 'none';
    
    allResults = [];
    showSuccess('已清除所有篩選條件');
}

// 清除所有資料
function clearAllData() {
    excelData = [];
    originalData = [];
    allResults = [];
    selectedItems = [];
    
    if (excelFileInput) excelFileInput.value = '';
    clearAllFilters();
    
    if (statusInfo) statusInfo.style.display = 'none';
    if (searchSection) searchSection.style.display = 'none';
    if (selectedSection) selectedSection.style.display = 'none';
    
    hideMessages();
    showSuccess('所有資料已清除');
}

// 匯出搜尋結果
function exportSearchResults() {
    if (allResults.length === 0) {
        showError('沒有搜尋結果可匯出');
        return;
    }
    
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(allResults);
    XLSX.utils.book_append_sheet(wb, ws, "搜尋結果");
    XLSX.writeFile(wb, `FS搜尋結果_${new Date().toISOString().split('T')[0]}.xlsx`);
    showSuccess('搜尋結果已匯出');
}

// 匯出選擇的項目
function exportSelectedItems() {
    if (selectedItems.length === 0) {
        showError('沒有選擇的項目可匯出');
        return;
    }
    
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(selectedItems);
    XLSX.utils.book_append_sheet(wb, ws, "選擇項目");
    XLSX.writeFile(wb, `FS選擇項目_${new Date().toISOString().split('T')[0]}.xlsx`);
    showSuccess('選擇項目已匯出');
}

// 顯示錯誤訊息
function showError(message) {
    if (!errorLog) return;
    errorLog.innerHTML = `❌ ${message}`;
    errorLog.style.display = 'block';
    if (successLog) successLog.style.display = 'none';
    
    setTimeout(() => {
        errorLog.style.display = 'none';
    }, 5000);
}

// 顯示成功訊息
function showSuccess(message) {
    if (!successLog) return;
    successLog.innerHTML = `✅ ${message}`;
    successLog.style.display = 'block';
    if (errorLog) errorLog.style.display = 'none';
    
    setTimeout(() => {
        successLog.style.display = 'none';
    }, 3000);
}

// 隱藏所有訊息
function hideMessages() {
    if (errorLog) errorLog.style.display = 'none';
    if (successLog) successLog.style.display = 'none';
}