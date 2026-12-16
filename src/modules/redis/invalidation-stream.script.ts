export const INVALIDATION_STREAM_CAPACITY = 1024;
export const INVALIDATION_HIT_HISTORY_LIMIT = 32;
export const INVALIDATION_STREAM_KEY = 'cache-meta:invalidation-stream:v1';

// Store the epoch on each entry so it survives trimming without a second Redis key.
// An empty event is the initial position marker and counts toward the capacity.
export const INVALIDATION_STREAM_SCRIPT = `
local stream = KEYS[1]
local head = redis.call('XREVRANGE', stream, '+', '-', 'COUNT', 1)[1]
local epoch = ARGV[1]
local event = ARGV[3]

if head then
  local fields = head[2]
  if fields[1] ~= 'epoch' or not fields[2] or fields[2] == '' then
    return redis.error_reply('Invalid cache invalidation stream epoch')
  end
  epoch = fields[2]
  if not event then
    return {epoch, head[1]}
  end
end

local id = redis.call('XADD', stream, 'MAXLEN', ARGV[2], '*', 'epoch', epoch, 'event', event or '')
-- Once XADD succeeds, report a DEL failure separately from an append failure.
if KEYS[2] then
  local deleted = redis.pcall('DEL', KEYS[2])
  if type(deleted) == 'table' and deleted.err then return {epoch, id, 'cleanup_failed'} end
end
return {epoch, id}
`;

export const READ_CACHE_HIT_SCRIPT = `
local raw = redis.call('GET', KEYS[1])
if not raw then return false end

local ok, cached = pcall(cjson.decode, raw)
if not ok or type(cached) ~= 'table' or cached.version ~= 1
  or type(cached.epoch) ~= 'string' or type(cached.id) ~= 'string'
  or not string.match(cached.id, '^%d+%-%d+$') or type(cached.payload) ~= 'string' then
  return false
end

local head = redis.call('XREVRANGE', KEYS[2], '+', '-', 'COUNT', 1)[1]
if not head or head[2][1] ~= 'epoch' or head[2][2] ~= cached.epoch then return false end
if head[1] == cached.id then return {cached.payload, {}} end

-- Redis 5 uses inclusive ranges. Include the anchor to detect trimming.
local entries = redis.call('XRANGE', KEYS[2], cached.id, head[1], 'COUNT', tonumber(ARGV[1]) + 1)
if #entries == 0 or entries[1][1] ~= cached.id or entries[#entries][1] ~= head[1] then return false end

local events = {}
for index = 2, #entries do
  local fields = entries[index][2]
  if fields[1] ~= 'epoch' or fields[2] ~= cached.epoch or fields[3] ~= 'event'
    or not fields[4] or fields[4] == '' then
    return false
  end
  events[#events + 1] = fields[4]
end
return {cached.payload, events}
`;

export const READ_CACHE_MISS_HISTORY_SCRIPT = `
local head = redis.call('XREVRANGE', KEYS[1], '+', '-', 'COUNT', 1)[1]
if not head or head[2][1] ~= 'epoch' or head[2][2] ~= ARGV[1] then return false end

-- Redis 5 uses inclusive ranges. Require both the anchor and the current head.
local entries = redis.call('XRANGE', KEYS[1], ARGV[2], head[1], 'COUNT', tonumber(ARGV[3]) + 1)
if #entries == 0 or entries[1][1] ~= ARGV[2] or entries[#entries][1] ~= head[1] then return false end

local events = {}
for index = 2, #entries do
  local fields = entries[index][2]
  if fields[1] ~= 'epoch' or fields[2] ~= ARGV[1] or fields[3] ~= 'event'
    or not fields[4] or fields[4] == '' then
    return false
  end
  events[#events + 1] = fields[4]
end
return {head[1], events}
`;

export const SET_CACHE_IF_CURRENT_SCRIPT = `
local head = redis.call('XREVRANGE', KEYS[2], '+', '-', 'COUNT', 1)[1]
if not head or head[1] ~= ARGV[2] or head[2][1] ~= 'epoch' or head[2][2] ~= ARGV[1] then
  return 0
end

local entry = cjson.encode({version = 1, epoch = ARGV[1], id = ARGV[2], payload = ARGV[3]})
redis.call('SET', KEYS[1], entry, 'PX', ARGV[4])
return 1
`;
