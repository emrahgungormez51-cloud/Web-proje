extends Node
class_name BusinessManager

signal cash_changed(new_cash: int)
signal business_changed

const SAVE_PATH := "user://city_tycoon_save.json"
const STAFF_HIRE_COST := 650
const MAX_STAFF := 3

var cash := 3200
var owned_business: Dictionary = {}
var employees: int = 0

func _ready() -> void:
	load_game()

func hire_employee() -> bool:
	if employees >= MAX_STAFF or cash < STAFF_HIRE_COST:
		return false
	cash -= STAFF_HIRE_COST
	employees += 1
	_save()
	cash_changed.emit(cash)
	business_changed.emit()
	return true

func fire_employee() -> bool:
	if employees <= 0:
		return false
	employees -= 1
	_save()
	business_changed.emit()
	return true

func purchase_stock(quantity: int = 16, cost: int = 300) -> bool:
	if quantity <= 0 or cash < cost:
		return false
	cash -= cost
	owned_business["stock"] = int(owned_business.get("stock", 20)) + quantity
	_save()
	cash_changed.emit(cash)
	return true

func complete_sale(price: int = 45) -> bool:
	var stock := int(owned_business.get("stock", 20))
	if stock <= 0:
		return false
	owned_business["stock"] = stock - 1
	cash += price
	owned_business["sales"] = int(owned_business.get("sales", 0)) + 1
	owned_business["revenue"] = int(owned_business.get("revenue", 0)) + price
	_save()
	cash_changed.emit(cash)
	business_changed.emit()
	return true

func load_game() -> void:
	if not FileAccess.file_exists(SAVE_PATH):
		return
	var file := FileAccess.open(SAVE_PATH, FileAccess.READ)
	if file == null:
		return
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	if parsed is Dictionary:
		cash = int(parsed.get("cash", cash))
		owned_business = parsed.get("business", {})
		employees = clampi(int(parsed.get("employees", 0)), 0, MAX_STAFF)
	cash_changed.emit(cash)

func _save() -> void:
	var file := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if file == null:
		push_error("CITY TYCOON save file could not be opened.")
		return
	file.store_string(JSON.stringify({
		"cash": cash,
		"business": owned_business,
		"employees": employees
	}))
