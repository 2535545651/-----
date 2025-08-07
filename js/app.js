document.addEventListener('DOMContentLoaded', function() {
    // 任务数据管理
    let tasks = [];
    let currentTask = null;
    let timerInterval = null;
    let remainingTime = 0;
    let duration = 15; // 默认15分钟
    let startTime = null; // 记录任务开始时间
    let priorityFilter = 'all';
    let energyFilter = 'all';
    let allowCompleted = false;

    // DOM元素
    const taskNameInput = document.getElementById('taskName');
    const taskTypeSelect = document.getElementById('taskType');
    const taskDurationSelect = document.getElementById('taskDuration');
    const customDurationDiv = document.getElementById('customDuration');
    const customDurationInput = document.getElementById('customDurationInput');
    const taskPrioritySelect = document.getElementById('taskPriority');
    const taskEnergySelect = document.getElementById('taskEnergy');
    const taskCategoryInput = document.getElementById('taskCategory');
    const addTaskBtn = document.getElementById('addTaskBtn');
    const activeTasksList = document.getElementById('activeTasksList');
    const taskCountSpan = document.getElementById('taskCount');
    const durationBtns = document.querySelectorAll('.duration-btn');
    const setCustomTimeBtn = document.getElementById('setCustomTimeBtn');
    const durationValueSpan = document.getElementById('durationValue');
    const priorityFilterBtns = document.querySelectorAll('.priority-filter');
    const energyFilterBtns = document.querySelectorAll('.energy-filter');
    const allowCompletedCheckbox = document.getElementById('allowCompleted');
    const drawTaskBtn = document.getElementById('drawTaskBtn');
    const noTaskSelectedDiv = document.getElementById('noTaskSelected');
    const taskDetailDiv = document.getElementById('taskDetail');
    const currentTaskNameSpan = document.getElementById('currentTaskName');
    const currentTaskTypeSpan = document.getElementById('currentTaskType');
    const currentTaskDurationSpan = document.getElementById('currentTaskDuration');
    const currentTaskPrioritySpan = document.getElementById('currentTaskPriority');
    const currentTaskEnergySpan = document.getElementById('currentTaskEnergy');
    const currentTaskCategorySpan = document.getElementById('currentTaskCategory');
    const redrawTaskBtn = document.getElementById('redrawTaskBtn');
    const timerDisplay = document.getElementById('timerDisplay');
    const startTimerBtn = document.getElementById('startTimerBtn');
    const pauseTimerBtn = document.getElementById('pauseTimerBtn');
    const resetTimerBtn = document.getElementById('resetTimerBtn');
    const completeTaskBtn = document.getElementById('completeTaskBtn');
    const completedTasksList = document.getElementById('completedTasksList');
    const completedCountSpan = document.getElementById('completedCount');

    // 初始化
    init();

    function init() {
        // 从localStorage加载任务
        loadTasks();
        // 渲染任务列表
        renderActiveTasks();
        // 更新已完成任务列表
        renderCompletedTasks();
        // 更新耗时统计
        updateTimeStatistics();
        // 初始化事件监听
        initEventListeners();
    }

    function loadTasks() {
        try {
            const savedTasks = localStorage.getItem('chaosPlannerTasks');
            if (savedTasks) {
                tasks = JSON.parse(savedTasks);
                // 确保所有任务都有必要的属性
                tasks = tasks.map(task => {
                    let updatedTask = { ...task };
                    
                    // 为一次性任务添加completed属性（如果不存在）
                    if (task.type === 'oneTime' && task.completed === undefined) {
                        updatedTask.completed = false;
                    }
                    // 为常规任务添加completedToday属性（如果不存在）
                    if (task.type === 'recurring' && task.completedToday === undefined) {
                        updatedTask.completedToday = false;
                    }
                    // 确保plannedDuration属性存在
                    if (updatedTask.plannedDuration === undefined) {
                        updatedTask.plannedDuration = updatedTask.duration || 0;
                    }
                    // 确保actualDuration属性存在
                    if (updatedTask.actualDuration === undefined) {
                        updatedTask.actualDuration = 0;
                    }
                    // 确保completionHistory属性存在
                    if (updatedTask.completionHistory === undefined) {
                        updatedTask.completionHistory = [];
                    }
                    
                    return updatedTask;
                });
                // 检查并重置每日任务状态
                checkAndResetDailyTasks();
            } else {
                tasks = [];
            }
        } catch (error) {
            console.error('Failed to load tasks from localStorage:', error);
            tasks = [];
        }
    }

    function checkAndResetDailyTasks() {
        const today = new Date().toDateString();
        const lastResetDate = localStorage.getItem('lastResetDate');

        if (lastResetDate !== today) {
            // 需要重置每日任务状态
            tasks = tasks.map(task => {
                if (task.type === 'recurring') {
                    return {
                        ...task,
                        completedToday: false
                    };
                }
                return task;
            });
            localStorage.setItem('lastResetDate', today);
            saveTasks();
        }
    }

    function saveTasks() {
        try {
            // 确保存储的数据结构一致
            const tasksToSave = tasks.map(task => {
                // 为一次性任务确保completed属性存在
                if (task.type === 'oneTime') {
                    return { ...task, completed: task.completed !== undefined ? task.completed : false };
                }
                // 为常规任务确保completedToday属性存在
                if (task.type === 'recurring') {
                    return { ...task, completedToday: task.completedToday !== undefined ? task.completedToday : false };
                }
                return task;
            });
            localStorage.setItem('chaosPlannerTasks', JSON.stringify(tasksToSave));
        } catch (error) {
            console.error('Failed to save tasks to localStorage:', error);
        }
    }

    function initEventListeners() {
        // 添加任务按钮
        addTaskBtn.addEventListener('click', addTask);

        // 任务时长选择 - 优化版本
        taskDurationSelect.addEventListener('change', function() {
            if (this.value === 'custom') {
                customDurationDiv.classList.remove('hidden');
                // 自动聚焦到输入框
                setTimeout(() => customDurationInput.focus(), 100);
            } else {
                customDurationDiv.classList.add('hidden');
            }
        });

        // 空档时长按钮
        durationBtns.forEach(btn => {
            btn.addEventListener('click', function() {
                durationBtns.forEach(b => {
                    b.classList.remove('border-blue-500', 'bg-blue-50', 'text-blue-700');
                    b.classList.add('border-gray-300', 'hover:border-blue-500', 'hover:bg-blue-50', 'hover:text-blue-700');
                });
                this.classList.remove('border-gray-300', 'hover:border-blue-500', 'hover:bg-blue-50', 'hover:text-blue-700');
                this.classList.add('border-blue-500', 'bg-blue-50', 'text-blue-700');
                duration = parseInt(this.dataset.duration);
                durationValueSpan.textContent = `${duration}分钟`;
                updateDrawButtonState();
            });
        });

        // 设置自定义时长 (任务池管理板块) - 优化版本
        const setCustomDurationBtn = document.getElementById('setCustomDurationBtn');
        if (setCustomDurationBtn) {
            setCustomDurationBtn.addEventListener('click', function() {
                const customTime = parseInt(customDurationInput.value);
                if (!isNaN(customTime) && customTime > 0) {
                    // 显示成功提示
                    showNotification(`已设置自定义时长: ${customTime}分钟`);
                    // 隐藏自定义时长输入框
                    customDurationDiv.classList.add('hidden');
                    // 清空输入框
                    customDurationInput.value = '';
                    // 重置选择框为默认值
                    taskDurationSelect.value = '15';
                } else {
                    // 显示错误提示
                    showNotification('请输入有效的时长（大于0的数字）');
                    // 聚焦到输入框
                    customDurationInput.focus();
                }
            });
        }

        // 添加自定义时长输入框的回车事件
        customDurationInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                setCustomDurationBtn.click();
            }
        });

        // 设置自定义时长 (任务抽取板块)
        setCustomTimeBtn.addEventListener('click', function() {
            // 获取任务抽取板块中的自定义时长输入
            const customTimeInput = document.getElementById('customTimeInput');
            const customTime = parseInt(customTimeInput.value);
            if (!isNaN(customTime) && customTime > 0) {
                duration = customTime;
                durationValueSpan.textContent = `${duration}分钟`;
                // 更新按钮状态
                durationBtns.forEach(b => {
                    b.classList.remove('border-blue-500', 'bg-blue-50', 'text-blue-700');
                    b.classList.add('border-gray-300', 'hover:border-blue-500', 'hover:bg-blue-50', 'hover:text-blue-700');
                });
                updateDrawButtonState();
            }
        });

        // 优先级筛选
        priorityFilterBtns.forEach(btn => {
            btn.addEventListener('click', function() {
                priorityFilter = this.dataset.priority;
                priorityFilterBtns.forEach(b => b.classList.remove('border-blue-500', 'bg-blue-50', 'text-blue-700'));
                this.classList.add('border-blue-500', 'bg-blue-50', 'text-blue-700');
                updateDrawButtonState();
            });
        });

        // 能量等级筛选
        energyFilterBtns.forEach(btn => {
            btn.addEventListener('click', function() {
                energyFilter = this.dataset.energy;
                energyFilterBtns.forEach(b => b.classList.remove('border-purple-500', 'bg-purple-50', 'text-purple-700'));
                this.classList.add('border-purple-500', 'bg-purple-50', 'text-purple-700');
                updateDrawButtonState();
            });
        });

        // 允许抽取已完成任务
        allowCompletedCheckbox.addEventListener('change', function() {
            allowCompleted = this.checked;
            updateDrawButtonState();
        });

        // 抽取任务按钮
        drawTaskBtn.addEventListener('click', drawTask);

        // 重新抽取按钮
        redrawTaskBtn.addEventListener('click', drawTask);

        // 计时器按钮
        startTimerBtn.addEventListener('click', startTimer);
        pauseTimerBtn.addEventListener('click', pauseTimer);
        resetTimerBtn.addEventListener('click', resetTimer);

        // 标记任务完成
        completeTaskBtn.addEventListener('click', completeCurrentTask);
    }

    function addTask() {
        const name = taskNameInput.value.trim();
        if (!name) {
            alert('请输入任务名称');
            return;
        }

        const type = taskTypeSelect.value;
        let duration;
        if (taskDurationSelect.value === 'custom') {
            duration = parseInt(customDurationInput.value);
            if (isNaN(duration) || duration <= 0) {
                alert('请输入有效的自定义时长');
                customDurationInput.focus();
                return;
            }
        } else {
            duration = parseInt(taskDurationSelect.value);
        }
        const priority = taskPrioritySelect.value;
        const energy = taskEnergySelect.value;
        const category = taskCategoryInput.value.trim() || '未分类';

        const newTask = {
            id: Date.now(),
            name,
            type,
            duration,
            priority,
            energy,
            category,
            completed: type === 'oneTime' ? false : undefined,
            completedToday: type === 'recurring' ? false : undefined,
            plannedDuration: duration, // 计划时间
            actualDuration: 0, // 实际花费时间（累计）
            completionHistory: [], // 完成历史记录
            createdAt: new Date().toISOString()
        };

        tasks.push(newTask);
        saveTasks();
        renderActiveTasks();

        // 清空输入框
        taskNameInput.value = '';
        taskCategoryInput.value = '';
        taskDurationSelect.value = '15';
        customDurationDiv.classList.add('hidden');
        customDurationInput.value = '';

        // 聚焦到任务名称输入框
        taskNameInput.focus();

        // 更新抽取按钮状态
        updateDrawButtonState();
        
        // 显示成功提示
        showNotification(`任务"${name}"已添加到任务池！`);
    }

    function renderActiveTasks() {
        const activeTasks = tasks.filter(task => {
            // 显示未完成的一次性任务和未完成的常规任务
            return (task.type === 'oneTime' && !task.completed) || (task.type === 'recurring' && !task.completedToday);
        });



        taskCountSpan.textContent = activeTasks.length;

        if (activeTasks.length === 0) {
            activeTasksList.innerHTML = `
                <div class="text-center text-gray-500 py-8">
                    <i class="fas fa-tasks text-4xl mb-3 opacity-30"></i>
                    <p>暂无任务，请添加任务到任务池</p>
                </div>
            `;
            return;
        }

        activeTasksList.innerHTML = '';
        activeTasks.forEach(task => {
            const taskEl = document.createElement('div');
            taskEl.className = 'bg-white border border-gray-200 rounded-lg p-3 shadow-sm hover:shadow transition duration-300';
            taskEl.innerHTML = `
                <div class="flex justify-between items-start">
                    <div>
                        <h4 class="font-medium text-gray-800 mb-1">${task.name}</h4>
                        <div class="flex flex-wrap gap-1 mb-1">
                            <span class="px-1.5 py-0.5 bg-blue-100 text-blue-800 text-xs font-medium rounded-full">${task.type === 'oneTime' ? '一次性' : '常规'}</span>
                            <span class="px-1.5 py-0.5 bg-green-100 text-green-800 text-xs font-medium rounded-full">${task.duration}分钟</span>
                            <span class="px-1.5 py-0.5 ${task.priority === 'high' ? 'bg-red-100 text-red-800' : task.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'} text-xs font-medium rounded-full">${task.priority === 'high' ? '高' : task.priority === 'medium' ? '中' : '低'}优先级</span>
                            <span class="px-1.5 py-0.5 ${task.energy === 'high' ? 'bg-red-100 text-red-800' : task.energy === 'medium' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'} text-xs font-medium rounded-full">${task.energy === 'high' ? '高' : task.energy === 'medium' ? '中' : '低'}能量</span>
                            <span class="px-1.5 py-0.5 bg-gray-100 text-gray-800 text-xs font-medium rounded-full">${task.category}</span>
                        </div>
                    </div>
                    <div class="flex space-x-1">
                        <button class="start-task p-1.5 text-green-500 hover:text-green-600 hover:bg-green-50 rounded-full transition duration-300" data-id="${task.id}">
                            <i class="fas fa-play text-sm"></i>
                        </button>
                        <button class="edit-task p-1.5 text-gray-500 hover:text-blue-500 hover:bg-blue-50 rounded-full transition duration-300" data-id="${task.id}">
                            <i class="fas fa-edit text-sm"></i>
                        </button>
                        <button class="delete-task p-1.5 text-gray-500 hover:text-red-500 hover:bg-red-50 rounded-full transition duration-300" data-id="${task.id}">
                            <i class="fas fa-trash-alt text-sm"></i>
                        </button>
                    </div>
                </div>
            `;
            activeTasksList.appendChild(taskEl);

            // 添加开始、编辑和删除事件
            taskEl.querySelector('.start-task').addEventListener('click', function() {
                startTaskDirectly(task.id);
            });
            taskEl.querySelector('.edit-task').addEventListener('click', function() {
                editTask(task.id);
            });
            taskEl.querySelector('.delete-task').addEventListener('click', function() {
                deleteTask(task.id);
            });
        });
    }

    // 直接从任务池开始任务
    function startTaskDirectly(id) {
        const taskIndex = tasks.findIndex(task => task.id === id);
        if (taskIndex === -1) return;

        // 设置当前任务
        currentTask = tasks[taskIndex];
        remainingTime = currentTask.duration * 60;
        startTime = null; // 重置开始时间

        // 显示任务详情
        showTaskDetail();

        // 重置计时器
        resetTimer();
    }

    // 从已完成任务列表再次开始任务
    function restartTask(id) {
        const taskIndex = tasks.findIndex(task => task.id === id);
        if (taskIndex === -1) return;

        const task = tasks[taskIndex];
        
        // 设置当前任务
        currentTask = task;
        remainingTime = currentTask.duration * 60;
        startTime = null; // 重置开始时间

        // 显示任务详情
        showTaskDetail();

        // 重置计时器
        resetTimer();

        // 显示提示
        showNotification(`重新开始任务: ${task.name}`);
    }

    function renderCompletedTasks() {
        const completedTasks = tasks.filter(task => {
            // 一次性任务：显示已完成的
            if (task.type === 'oneTime' && task.completed) {
                return true;
            }
            // 常规任务：只显示今日完成的
            if (task.type === 'recurring' && task.completedToday) {
                return true;
            }
            return false;
        });



        completedCountSpan.textContent = completedTasks.length;

        if (completedTasks.length === 0) {
            completedTasksList.innerHTML = `
                <div class="text-center text-gray-400 py-4">
                    <p>暂无已完成任务</p>
                </div>
            `;
            return;
        }

        completedTasksList.innerHTML = '';
        completedTasks.forEach(task => {
            // 计算累计完成次数和总耗时
            let totalPlannedMinutes = 0;
            let totalActualMinutes = 0;
            let completionCount = 0;
            
            if (task.completionHistory && task.completionHistory.length > 0) {
                // 使用完成历史计算累计数据
                completionCount = task.completionHistory.length;
                task.completionHistory.forEach(record => {
                    totalPlannedMinutes += (record.plannedDuration || 0) / 60;
                    totalActualMinutes += (record.duration || 0) / 60;
                });
            } else {
                // 兼容旧数据：单次完成
                completionCount = 1;
                totalPlannedMinutes = task.plannedDuration || 0;
                totalActualMinutes = (task.actualDuration || 0) / 60;
            }
            
            // 格式化时间显示
            const wholeMinutes = Math.floor(totalActualMinutes);
            const actualSeconds = Math.round((totalActualMinutes - wholeMinutes) * 60);
            const timeDisplay = `${totalPlannedMinutes}分钟 / ${wholeMinutes}分${actualSeconds}秒`;
            const countDisplay = completionCount > 1 ? ` (${completionCount}次)` : '';

            const taskEl = document.createElement('div');
            taskEl.className = 'bg-gray-50 border border-gray-200 rounded-lg p-3 shadow-sm';
            taskEl.innerHTML = `
                <div class="flex justify-between items-start">
                    <div>
                        <h4 class="font-medium text-gray-600 mb-1 line-through">${task.name}</h4>
                        <div class="flex flex-wrap gap-1 mb-1">
                            <span class="px-1.5 py-0.5 bg-blue-100 text-blue-800 text-xs font-medium rounded-full">${task.type === 'oneTime' ? '一次性' : '常规'}</span>
                            <span class="px-1.5 py-0.5 bg-green-100 text-green-800 text-xs font-medium rounded-full">${task.duration}分钟</span>
                            <span class="px-1.5 py-0.5 ${task.priority === 'high' ? 'bg-red-100 text-red-800' : task.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'} text-xs font-medium rounded-full">${task.priority === 'high' ? '高' : task.priority === 'medium' ? '中' : '低'}优先级</span>
                            <span class="px-1.5 py-0.5 ${task.energy === 'high' ? 'bg-red-100 text-red-800' : task.energy === 'medium' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'} text-xs font-medium rounded-full">${task.energy === 'high' ? '高' : task.energy === 'medium' ? '中' : '低'}能量</span>
                            <span class="px-1.5 py-0.5 bg-gray-100 text-gray-800 text-xs font-medium rounded-full">${task.category}</span>
                            <span class="px-1.5 py-0.5 bg-purple-100 text-purple-800 text-xs font-medium rounded-full">计划/实际: ${timeDisplay}${countDisplay}</span>
                        </div>
                    </div>
                    <div class="flex space-x-1">
                        <button class="restart-task p-1.5 text-blue-500 hover:text-blue-600 hover:bg-blue-50 rounded-full transition duration-300" data-id="${task.id}" title="再次开始">
                            <i class="fas fa-play text-sm"></i>
                        </button>
                        <button class="undo-complete p-1.5 text-gray-500 hover:text-green-500 hover:bg-green-50 rounded-full transition duration-300" data-id="${task.id}" title="撤销完成">
                            <i class="fas fa-undo text-sm"></i>
                        </button>
                    </div>
                </div>
            `;
            completedTasksList.appendChild(taskEl);

            // 添加再次开始事件
            taskEl.querySelector('.restart-task').addEventListener('click', function() {
                restartTask(task.id);
            });
            
            // 添加撤销完成事件
            taskEl.querySelector('.undo-complete').addEventListener('click', function() {
                undoCompleteTask(task.id);
            });
        });
    }

    function editTask(id) {
        const taskIndex = tasks.findIndex(task => task.id === id);
        if (taskIndex === -1) return;

        const task = tasks[taskIndex];
        taskNameInput.value = task.name;
        taskTypeSelect.value = task.type;
        if (task.duration === 15 || task.duration === 30 || task.duration === 60) {
            taskDurationSelect.value = task.duration;
            customDurationDiv.classList.add('hidden');
        } else {
            taskDurationSelect.value = 'custom';
            customDurationDiv.classList.remove('hidden');
            customDurationInput.value = task.duration;
        }
        taskPrioritySelect.value = task.priority;
        taskEnergySelect.value = task.energy;
        taskCategoryInput.value = task.category;

        // 删除原任务
        tasks.splice(taskIndex, 1);
        saveTasks();
        renderActiveTasks();

        // 聚焦到任务名称输入框
        taskNameInput.focus();
    }

    function deleteTask(id) {
        if (confirm('确定要删除这个任务吗？')) {
            tasks = tasks.filter(task => task.id !== id);
            saveTasks();
            renderActiveTasks();
            updateDrawButtonState();
        }
    }

    function undoCompleteTask(id) {
        const taskIndex = tasks.findIndex(task => task.id === id);
        if (taskIndex === -1) return;

        const task = tasks[taskIndex];
        

        
        if (task.type === 'oneTime') {
            // 一次性任务：撤销完成状态，清空完成历史
            task.completed = false;
            task.completionHistory = [];
            task.actualDuration = 0;
            task.completedAt = null;
        } else {
            // 常规任务：撤销今日完成状态，移除今日的完成记录，但保留历史记录
            task.completedToday = false;
            
            if (task.completionHistory && task.completionHistory.length > 0) {
                // 移除最后一次完成记录（今日的）
                const lastRecord = task.completionHistory[task.completionHistory.length - 1];
                if (lastRecord) {
                    const lastRecordDate = new Date(lastRecord.completedAt).toDateString();
                    const today = new Date().toDateString();
                    
                    // 检查是否是今天完成的（更严格的比较）
                    const lastRecordTime = new Date(lastRecord.completedAt);
                    const todayStart = new Date();
                    todayStart.setHours(0, 0, 0, 0);
                    const todayEnd = new Date();
                    todayEnd.setHours(23, 59, 59, 999);
                    
                    const isTodayCompleted = lastRecordTime >= todayStart && lastRecordTime <= todayEnd;
                    
                    if (isTodayCompleted) {
                        // 移除今日的完成记录
                        task.completionHistory.pop();
                        // 重新计算累计实际耗时
                        task.actualDuration = task.completionHistory.reduce((total, record) => total + (record.duration || 0), 0);
                        
                        // 如果没有完成记录了，清空completedAt
                        if (task.completionHistory.length === 0) {
                            task.completedAt = null;
                        } else {
                            // 设置为最后一次完成的记录
                            task.completedAt = task.completionHistory[task.completionHistory.length - 1].completedAt;
                        }
                    }
                }
            }
        }



        saveTasks();
        renderActiveTasks();
        renderCompletedTasks();
        updateTimeStatistics(); // 更新耗时统计
        updateDrawButtonState();
    }

    function updateDrawButtonState() {
        // 筛选符合条件的任务
        const filteredTasks = filterTasks();
        drawTaskBtn.disabled = filteredTasks.length === 0;
    }

    function filterTasks() {
        return tasks.filter(task => {
            // 检查是否符合时长条件
            if (task.duration > duration) return false;

            // 检查是否符合优先级条件
            if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false;

            // 检查是否符合能量等级条件
            if (energyFilter !== 'all' && task.energy !== energyFilter) return false;

            // 检查是否已完成
            if (task.type === 'oneTime') {
                // 一次性任务必须未完成
                return !task.completed;
            } else {
                // 常规任务
                if (allowCompleted) {
                    // 允许抽取已完成的
                    return true;
                } else {
                    // 不允许抽取已完成的
                    return !task.completedToday;
                }
            }
        });
    }

    function drawTask() {
        const filteredTasks = filterTasks();
        if (filteredTasks.length === 0) {
            alert('没有符合条件的任务，请调整筛选条件或添加新任务');
            return;
        }

        // 根据抽取方式选择任务
        const drawMode = document.querySelector('input[name="drawMode"]:checked').value;
        let selectedTask;

        if (drawMode === 'random') {
            // 均匀随机
            selectedTask = filteredTasks[Math.floor(Math.random() * filteredTasks.length)];
        } else {
            // 加权随机（根据优先级）
            const weights = filteredTasks.map(task => {
                if (task.priority === 'high') return 3;
                if (task.priority === 'medium') return 2;
                return 1;
            });

            const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
            let random = Math.random() * totalWeight;

            for (let i = 0; i < filteredTasks.length; i++) {
                random -= weights[i];
                if (random <= 0) {
                    selectedTask = filteredTasks[i];
                    break;
                }
            }
        }

        // 设置当前任务
        currentTask = selectedTask;
        remainingTime = currentTask.duration * 60;

        // 显示任务详情
        showTaskDetail();

        // 重置计时器
        resetTimer();
    }

    function showTaskDetail() {
        noTaskSelectedDiv.classList.add('hidden');
        taskDetailDiv.classList.remove('hidden');

        currentTaskNameSpan.textContent = currentTask.name;
        currentTaskTypeSpan.textContent = currentTask.type === 'oneTime' ? '一次性任务' : '常规任务';
        currentTaskDurationSpan.textContent = `${currentTask.duration}分钟`;
        currentTaskPrioritySpan.textContent = `优先级: ${currentTask.priority === 'high' ? '高' : currentTask.priority === 'medium' ? '中' : '低'}`;
        currentTaskEnergySpan.textContent = `能量: ${currentTask.energy === 'high' ? '高' : currentTask.energy === 'medium' ? '中' : '低'}`;
        currentTaskCategorySpan.textContent = currentTask.category;

        // 设置优先级标签颜色
        if (currentTask.priority === 'high') {
            currentTaskPrioritySpan.className = 'px-2 py-1 bg-red-100 text-red-800 text-xs font-medium rounded-full';
        } else if (currentTask.priority === 'medium') {
            currentTaskPrioritySpan.className = 'px-2 py-1 bg-yellow-100 text-yellow-800 text-xs font-medium rounded-full';
        } else {
            currentTaskPrioritySpan.className = 'px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full';
        }

        // 设置能量标签颜色
        if (currentTask.energy === 'high') {
            currentTaskEnergySpan.className = 'px-2 py-1 bg-red-100 text-red-800 text-xs font-medium rounded-full';
        } else if (currentTask.energy === 'medium') {
            currentTaskEnergySpan.className = 'px-2 py-1 bg-yellow-100 text-yellow-800 text-xs font-medium rounded-full';
        } else {
            currentTaskEnergySpan.className = 'px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full';
        }
    }

    function startTimer() {
        if (timerInterval) return;

        // 记录开始时间
        if (!startTime) {
            startTime = new Date();
        }

        startTimerBtn.disabled = true;
        pauseTimerBtn.disabled = false;
        resetTimerBtn.disabled = false;

        timerInterval = setInterval(function() {
            remainingTime--;
            updateTimerDisplay();

            // 检查是否超时
            if (remainingTime <= 0) {
                // 改变计时器显示样式为红色
                timerDisplay.classList.add('text-red-600');
            }
        }, 1000);
    }

    function pauseTimer() {
        if (!timerInterval) return;

        clearInterval(timerInterval);
        timerInterval = null;
        startTimerBtn.disabled = false;
        pauseTimerBtn.disabled = true;
    }

    function resetTimer() {
        pauseTimer();
        remainingTime = currentTask ? currentTask.duration * 60 : 0;
        startTime = null; // 重置开始时间
        timerDisplay.classList.remove('text-red-600'); // 重置计时器样式
        updateTimerDisplay();
        startTimerBtn.disabled = false;
        pauseTimerBtn.disabled = true;
        resetTimerBtn.disabled = true;
    }

    function updateTimerDisplay() {
        const minutes = Math.floor(remainingTime / 60);
        const seconds = remainingTime % 60;
        timerDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }

    // 旧的completeCurrentTask函数已删除，保留带completedAt和统计更新的版本

    // 添加通知函数
    function showNotification(message) {
        // 创建通知元素
        const notification = document.createElement('div');
        notification.className = 'fixed bottom-4 right-4 bg-green-500 text-white px-4 py-2 rounded-lg shadow-lg z-50 transform translate-y-10 opacity-0 transition-all duration-300';
        notification.textContent = message;
        document.body.appendChild(notification);

        // 显示通知
        setTimeout(() => {
            notification.classList.remove('translate-y-10', 'opacity-0');
        }, 100);

        // 3秒后隐藏通知
        setTimeout(() => {
            notification.classList.add('translate-y-10', 'opacity-0');
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }

    // 更新耗时统计
    function updateTimeStatistics() {
        const today = new Date().toDateString();

        // 计算今日已完成任务的计划和实际耗时
        let todayPlannedMinutes = 0;
        let todayActualMinutes = 0;

        // 计算累计已完成任务的计划和实际耗时
        let totalPlannedMinutes = 0;
        let totalActualMinutes = 0;

        tasks.forEach(task => {
            // 检查任务是否有完成历史
            const hasCompletionHistory = task.completionHistory && task.completionHistory.length > 0;
            const isOneTimeCompleted = task.type === 'oneTime' && task.completed;
            const isRecurringCompleted = task.type === 'recurring' && hasCompletionHistory;

            if (isOneTimeCompleted || isRecurringCompleted) {
                // 计算累计统计（所有完成记录的总和）
                if (task.completionHistory && task.completionHistory.length > 0) {
                    // 使用完成历史计算累计统计
                    task.completionHistory.forEach(record => {
                        totalPlannedMinutes += (record.plannedDuration || 0) / 60;
                        totalActualMinutes += (record.duration || 0) / 60;
                        
                        // 检查是否是今天完成的
                        const completedDate = new Date(record.completedAt).toDateString();
                        if (completedDate === today) {
                            todayPlannedMinutes += (record.plannedDuration || 0) / 60;
                            todayActualMinutes += (record.duration || 0) / 60;
                        }
                    });
                } else {
                    // 兼容旧数据：使用单次完成记录
                    totalPlannedMinutes += task.plannedDuration || 0;
                    const actualMinutes = (task.actualDuration || 0) / 60;
                    totalActualMinutes += actualMinutes;

                    // 检查是否是今天完成的
                    if (task.completedAt) {
                        const completedDate = new Date(task.completedAt).toDateString();
                        if (completedDate === today) {
                            todayPlannedMinutes += task.plannedDuration || 0;
                            todayActualMinutes += actualMinutes;
                        }
                    } else if (task.type === 'recurring' && task.completedToday) {
                        // 对于常规任务，如果今天完成但没有completedAt，也计入今日统计
                        todayPlannedMinutes += task.plannedDuration || 0;
                        todayActualMinutes += actualMinutes;
                    }
                }
            }
        });

        // 格式化显示时间（保留一位小数）
        const formatTime = (minutes) => {
            if (minutes === 0) return '0分钟';
            const wholeMinutes = Math.floor(minutes);
            const decimalMinutes = Math.round((minutes - wholeMinutes) * 10);
            if (decimalMinutes === 0) {
                return `${wholeMinutes}分钟`;
            } else {
                return `${wholeMinutes}分${decimalMinutes * 6}秒`;
            }
        };

        // 更新UI显示
        document.getElementById('todayPlannedTime').textContent = formatTime(todayPlannedMinutes);
        document.getElementById('todayActualTime').textContent = formatTime(todayActualMinutes);
        document.getElementById('totalPlannedTime').textContent = formatTime(totalPlannedMinutes);
        document.getElementById('totalActualTime').textContent = formatTime(totalActualMinutes);
    }

    // 在任务完成时更新统计
    function completeCurrentTask() {
        if (!currentTask) return;

        const taskIndex = tasks.findIndex(task => task.id === currentTask.id);
        if (taskIndex === -1) return;

        // 计算本次实际花费时间（秒）
        const endTime = new Date();
        let thisCompletionDuration = 0;
        
        if (startTime) {
            thisCompletionDuration = Math.floor((endTime - startTime) / 1000);
        } else {
            // 如果没有启动计时器，使用计划时间作为实际时间
            thisCompletionDuration = currentTask.duration * 60;
        }

        // 累加实际花费时间
        tasks[taskIndex].actualDuration += thisCompletionDuration;
        
        // 记录完成历史
        const completionRecord = {
            completedAt: endTime.toISOString(),
            duration: thisCompletionDuration,
            plannedDuration: currentTask.duration * 60
        };
        tasks[taskIndex].completionHistory.push(completionRecord);
        
        // 记录完成时间（用于今日统计）
        tasks[taskIndex].completedAt = endTime.toISOString();

        if (currentTask.type === 'oneTime') {
            tasks[taskIndex].completed = true;
        } else {
            tasks[taskIndex].completedToday = true;
        }

        saveTasks();
        renderActiveTasks();
        renderCompletedTasks();
        updateTimeStatistics(); // 更新耗时统计

        // 重置当前任务
        currentTask = null;
        resetTimer();

        // 显示无任务状态
        noTaskSelectedDiv.classList.remove('hidden');
        taskDetailDiv.classList.add('hidden');

        // 更新抽取按钮状态
        updateDrawButtonState();

        // 显示完成提示
        showNotification('任务已完成！🎉');
    }
});