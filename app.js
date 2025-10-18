// 全局變數
let excelData = [];
let allResults = [];
let selectedItems = [];

// DOM 元素
const excelFileInput = document.getElementById('excelFile');
const startDateInput = document.getElementById('startDate');
const endDateInput = document.getElementById('endDate');
const dateSearchBtn = document.getElementById('dateSearchBtn');
const searchResultsBody = document.getElementById('searchResultsBody');
const selectedItemsBody = document.getElementById('selectedItemsBody');

// 導航選單
const shippingTab = document.getElementById('shippingTab');
const statementTab = document.getElementById('statementTab');
const shippingPage = document.getElementById('shippingPage');
const statementPage = document.getElementById('statementPage');

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    // 設定導航選單事件
    setupNavigationTabs();
    
    // 設定檔案上傳事件
    if (excelFileInput) {
        excelFileInput.addEventListener('change', handleFileUpload);
    }
    
    // 設定搜尋按鈕事件
    if (dateSearchBtn) {
        dateSearchBtn.addEventListener('click', searchByDateRange);
    }
});

// 設定導航選單
function setupNavigationTabs() {
    if (shippingTab) shippingTab.addEventListener('click', () => switchTab('shipping'));
    if (statementTab) statementTab.addEventListener('click', () => switchTab('statement'));
}

// 切換分頁
function switchTab(tabName) {
    // 移除所有活動狀態
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.page-content').forEach(page => page.classList.remove('active'));
    
    // 設定新的活動狀態
    switch(tabName) {
        case 'shipping':
            if (shippingTab) shippingTab.classList.add('active');
            if (shippingPage) shippingPage.classList.add('active');
            break;
        case 'statement':
            if (statementTab) statementTab.classList.add('active');
            if (statementPage) statementPage.classList.add('active');
            break;
    }
}

// 處理檔案上傳
function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    console.log('正在讀取檔案:', file.name);
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            
            // 取得第一個工作表
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];
            
            // 轉換為JSON格式
            excelData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
            
            console.log('Excel資料載入成功，共', excelData.length, '行資料');
            console.log('標題列:', excelData[0]);
            console.log('前3行資料:', excelData.slice(0, 3));
            
            // 分析欄位結構
            if (excelData.length > 0) {
                const headers = excelData[0];
                console.log('檢測到的欄位:');
                headers.forEach((header, index) => {
                    console.log(`第${index + 1}欄: "${header}"`);
                });
            }
            
            alert(`Excel檔案載入成功！共讀取 ${excelData.length - 1} 筆資料`);
            
        } catch (error) {
            console.error('讀取Excel檔案時發生錯誤:', error);
            alert('讀取Excel檔案時發生錯誤，請確認檔案格式正確。');
        }
    };
    reader.readAsArrayBuffer(file);
}

// 按時間區間搜尋
function searchByDateRange() {
    if (excelData.length === 0) {
        alert('請先上傳Excel檔案');
        return;
    }
    
    const startDate = startDateInput.value;
    const endDate = endDateInput.value;
    
    if (!startDate || !endDate) {
        alert('請選擇開始日期和結束日期');
        return;
    }
    
    if (new Date(startDate) > new Date(endDate)) {
        alert('開始日期不能大於結束日期');
        return;
    }
    
    // 搜尋符合條件的資料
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
    
    // 找出欄位索引（根據客戶Excel的固定格式）
    const headers = excelData[0];
    let partNumberIndex = 2;  // C欄位 (料號)
    let quantityIndex = -1;   // 數量欄位待確認
    let poNumberIndex = 12;   // M欄位 (PO單號)
    let micStartDateIndex = 38; // AM欄位 (MIC需求起日)
    let micEndDateIndex = -1; // MIC需求訖日欄位待確認
    
    // 尋找數量和MIC需求訖日欄位
    headers.forEach((header, index) => {
        const headerStr = String(header).toLowerCase().trim();
        
        // 數量欄位匹配
        if (headerStr.includes('數量') || headerStr.includes('qty') || 
            headerStr.includes('quantity') || headerStr.includes('需求數量') ||
            headerStr.includes('訂購數量')) {
            quantityIndex = index;
        } 
        // MIC需求訖日欄位匹配
        else if ((headerStr.includes('mic') || headerStr.includes('需求')) && 
                 (headerStr.includes('訖') || headerStr.includes('end') || 
                  headerStr.includes('結束') || headerStr.includes('to'))) {
            micEndDateIndex = index;
        }
    });
    
    console.log('Excel標題列 (前50個欄位):', headers.slice(0, 50));
    console.log('Excel標題列總數:', headers.length);
    
    // 顯示關鍵欄位的標題
    console.log('關鍵欄位資訊:', {
        'C欄位(料號)': `索引${partNumberIndex}: ${headers[partNumberIndex]}`,
        'M欄位(PO單號)': `索引${poNumberIndex}: ${headers[poNumberIndex]}`,
        'AM欄位(MIC需求起日)': `索引${micStartDateIndex}: ${headers[micStartDateIndex]}`,
        '數量欄位': `索引${quantityIndex}: ${headers[quantityIndex]}`,
        'MIC需求訖日': `索引${micEndDateIndex}: ${headers[micEndDateIndex]}`
    });
    
    // 如果找不到MIC需求起日欄位，嘗試其他可能的日期欄位
    if (micStartDateIndex === -1) {
        headers.forEach((header, index) => {
            const headerStr = String(header).toLowerCase();
            if (headerStr.includes('日期') || headerStr.includes('date') ||
                headerStr.includes('時間') || headerStr.includes('交期')) {
                micStartDateIndex = index;
                console.log('使用替代日期欄位:', headerStr);
            }
        });
    }
    
    if (micStartDateIndex === -1) {
        alert('找不到日期相關欄位，請確認Excel檔案包含日期資訊');
        return results;
    }
    
    // 搜尋資料
    let totalRows = 0;
    let matchedRows = 0;
    
    console.log('開始搜尋資料...');
    console.log('Excel總行數:', excelData.length);
    console.log('搜尋日期範圍:', { startDate, endDate });
    
    for (let i = 1; i < excelData.length; i++) {
        const row = excelData[i];
        if (!row || row.length === 0) continue;
        
        totalRows++;
        
        let micStartDate = '';
        if (micStartDateIndex >= 0 && row[micStartDateIndex]) {
            micStartDate = convertExcelDate(row[micStartDateIndex]);
        }
        
        // 除錯：顯示前5筆資料的詳細資訊
        if (i <= 5) {
            console.log(`第${i}行資料:`, {
                料號: row[2], // C欄位
                PO單號: row[12], // M欄位
                AM欄位原始值: row[38], // AM欄位
                轉換後日期: micStartDate,
                是否符合日期範圍: micStartDate ? isDateInRange(micStartDate, startDate, endDate) : false
            });
        }
        
        // 檢查日期是否在搜尋範圍內
        if (micStartDate && isDateInRange(micStartDate, startDate, endDate)) {
            matchedRows++;
            const result = {
                partNumber: row[partNumberIndex] || '',
                quantity: row[quantityIndex] || '',
                poNumber: row[poNumberIndex] || '',
                micStartDate: micStartDate,
                micEndDate: micEndDateIndex >= 0 ? convertExcelDate(row[micEndDateIndex]) : '',
                rowIndex: i // 保存原始行索引用於除錯
            };
            results.push(result);
            
            // 除錯：顯示匹配的資料
            if (matchedRows <= 5) {
                console.log(`找到匹配第${matchedRows}筆 (行${i}):`, result);
            }
        }
    }
    
    console.log(`總共處理 ${totalRows} 行資料，找到 ${matchedRows} 筆符合日期條件的資料`);
    console.log('搜尋條件:', { startDate, endDate });
    
    console.log(`搜尋完成，找到 ${results.length} 筆符合條件的資料`);
    allResults = results;
    return results;
}

// 轉換Excel日期格式
function convertExcelDate(excelDate) {
    if (!excelDate && excelDate !== 0) return '';
    
    // 如果是Excel的數字日期格式（最常見的情況）
    if (typeof excelDate === 'number') {
        // Excel日期是從1900年1月1日開始計算的天數
        // 但Excel有個bug，把1900當作閏年，所以需要修正
        let date;
        if (excelDate > 59) {
            // 1900年3月1日之後，需要減1天來修正Excel的bug
            date = new Date(1900, 0, excelDate - 1);
        } else {
            date = new Date(1900, 0, excelDate);
        }
        
        const result = date.toISOString().split('T')[0];
        return result;
    }
    
    // 如果已經是字串格式的日期
    if (typeof excelDate === 'string') {
        // 移除可能的時間部分，只保留日期
        let dateStr = excelDate.trim().split(' ')[0];
        
        // 如果字串看起來像數字，嘗試當作Excel數字日期處理
        if (/^\d+(\.\d+)?$/.test(dateStr)) {
            const numDate = parseFloat(dateStr);
            return convertExcelDate(numDate);
        }
        
        // 嘗試解析各種日期格式
        let date;
        
        // 處理 2025/9/9 或 2025/09/09 格式
        if (dateStr.includes('/')) {
            const parts = dateStr.split('/');
            if (parts.length === 3) {
                const year = parseInt(parts[0]);
                const month = parseInt(parts[1]) - 1; // JavaScript月份從0開始
                const day = parseInt(parts[2]);
                date = new Date(year, month, day);
            }
        }
        // 處理 2025-09-09 格式
        else if (dateStr.includes('-')) {
            date = new Date(dateStr);
        }
        // 處理 20250909 數字字串格式
        else if (/^\d{8}$/.test(dateStr)) {
            const year = parseInt(dateStr.substring(0, 4));
            const month = parseInt(dateStr.substring(4, 6)) - 1;
            const day = parseInt(dateStr.substring(6, 8));
            date = new Date(year, month, day);
        }
        // 其他格式嘗試直接解析
        else {
            date = new Date(dateStr);
        }
        
        if (!isNaN(date.getTime())) {
            const result = date.toISOString().split('T')[0];
            return result;
        }
        
        return dateStr; // 如果轉換失敗，返回原始字串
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

// 顯示搜尋結果
function displaySearchResults(results) {
    searchResultsBody.innerHTML = '';
    
    // 更新結果筆數顯示
    const resultCountElement = document.getElementById('resultCount');
    if (resultCountElement) {
        resultCountElement.textContent = `(共有 ${results.length} 筆資料)`;
    }
    
    if (results.length === 0) {
        searchResultsBody.innerHTML = '<tr><td colspan="6">沒有找到符合條件的資料</td></tr>';
        return;
    }
    
    results.forEach((item, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${item.partNumber}</td>
            <td>${item.quantity}</td>
            <td>${item.poNumber}</td>
            <td>${item.micStartDate}</td>
            <td>${item.micEndDate}</td>
            <td>
                <button class="select-btn" onclick="selectItem(${index})">選擇</button>
            </td>
        `;
        searchResultsBody.appendChild(row);
    });
}

// 選擇項目
function selectItem(index) {
    const item = allResults[index];
    
    // 檢查是否已經選擇過
    const alreadySelected = selectedItems.some(selected => 
        selected.partNumber === item.partNumber && 
        selected.poNumber === item.poNumber &&
        selected.micStartDate === item.micStartDate
    );
    
    if (alreadySelected) {
        alert('此項目已經被選擇');
        return;
    }
    
    selectedItems.push(item);
    displaySelectedItems();
    
    // 更新搜尋結果中的按鈕狀態
    const button = document.querySelector(`#searchResultsBody tr:nth-child(${index + 1}) button`);
    if (button) {
        button.textContent = '已選擇';
        button.className = 'selected-btn';
        button.disabled = true;
    }
}

// 顯示已選擇的項目
function displaySelectedItems() {
    selectedItemsBody.innerHTML = '';
    
    if (selectedItems.length === 0) {
        selectedItemsBody.innerHTML = '<tr><td colspan="6">尚未選擇任何項目</td></tr>';
        return;
    }
    
    selectedItems.forEach((item, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${item.partNumber}</td>
            <td>${item.quantity}</td>
            <td>${item.poNumber}</td>
            <td>${item.micStartDate}</td>
            <td>${item.micEndDate}</td>
            <td>
                <button class="remove-btn" onclick="removeSelectedItem(${index})">移除</button>
            </td>
        `;
        selectedItemsBody.appendChild(row);
    });
}

// 移除選擇的項目
function removeSelectedItem(index) {
    selectedItems.splice(index, 1);
    displaySelectedItems();
    
    // 重新顯示搜尋結果以更新按鈕狀態
    if (allResults.length > 0) {
        displaySearchResults(allResults);
    }
}