extends CanvasLayer
class_name CityTycoonUI

var cash_label: Label

func _ready() -> void:
	var panel := PanelContainer.new()
	panel.position = Vector2(18, 18)
	panel.custom_minimum_size = Vector2(220, 54)
	add_child(panel)
	cash_label = Label.new()
	cash_label.text = "CITY TYCOON  |  $3,200"
	cash_label.add_theme_font_size_override("font_size", 20)
	panel.add_child(cash_label)
	var hint := Label.new()
	hint.text = "WASD: Yürü  |  Shift: Koş  |  Fare: Kamera"
	hint.position = Vector2(18, 82)
	add_child(hint)
