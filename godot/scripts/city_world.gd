extends Node3D
class_name CityWorld

const BLOCKS := 7
const BLOCK_SIZE := 24.0
const ROAD_WIDTH := 10.0
const SIDEWALK_WIDTH := 3.0

@onready var player_script := preload("res://scripts/player_controller.gd")

var player: CharacterBody3D
var business_manager: Node

func _ready() -> void:
	_build_environment()
	_build_city()
	_spawn_player()
	business_manager = Node.new()
	business_manager.name = "BusinessManager"
	business_manager.set_script(preload("res://scripts/business_manager.gd"))
	add_child(business_manager)

func _build_environment() -> void:
	var world_environment := WorldEnvironment.new()
	var environment := Environment.new()
	environment.background_mode = Environment.BG_SKY
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.ambient_light_color = Color(0.68, 0.72, 0.78)
	environment.ambient_light_energy = 0.8
	world_environment.environment = environment
	add_child(world_environment)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-48.0, -32.0, 0.0)
	sun.light_energy = 1.4
	sun.shadow_enabled = true
	add_child(sun)

func _build_city() -> void:
	_add_box("Ground", Vector3(BLOCKS * BLOCK_SIZE + 80.0, 0.2, BLOCKS * BLOCK_SIZE + 80.0), Vector3(0.0, -0.12, 0.0), Color(0.23, 0.34, 0.24), true)
	var extent := BLOCKS * BLOCK_SIZE
	for index in range(BLOCKS + 1):
		var offset := -extent * 0.5 + index * BLOCK_SIZE
		_add_box("Road_NS", Vector3(ROAD_WIDTH, 0.12, extent + ROAD_WIDTH), Vector3(offset, 0.05, 0.0), Color(0.12, 0.13, 0.14), false)
		_add_box("Road_EW", Vector3(extent + ROAD_WIDTH, 0.12, ROAD_WIDTH), Vector3(0.0, 0.05, offset), Color(0.12, 0.13, 0.14), false)
		_add_box("Sidewalk_NS_A", Vector3(SIDEWALK_WIDTH, 0.22, extent + ROAD_WIDTH), Vector3(offset - ROAD_WIDTH * 0.5 - SIDEWALK_WIDTH * 0.5, 0.12, 0.0), Color(0.58, 0.59, 0.57), false)
		_add_box("Sidewalk_NS_B", Vector3(SIDEWALK_WIDTH, 0.22, extent + ROAD_WIDTH), Vector3(offset + ROAD_WIDTH * 0.5 + SIDEWALK_WIDTH * 0.5, 0.12, 0.0), Color(0.58, 0.59, 0.57), false)
		_add_box("Sidewalk_EW_A", Vector3(extent + ROAD_WIDTH, 0.22, SIDEWALK_WIDTH), Vector3(0.0, 0.12, offset - ROAD_WIDTH * 0.5 - SIDEWALK_WIDTH * 0.5), Color(0.58, 0.59, 0.57), false)
		_add_box("Sidewalk_EW_B", Vector3(extent + ROAD_WIDTH, 0.22, SIDEWALK_WIDTH), Vector3(0.0, 0.12, offset + ROAD_WIDTH * 0.5 + SIDEWALK_WIDTH * 0.5), Color(0.58, 0.59, 0.57), false)
	for x in range(BLOCKS):
		for z in range(BLOCKS):
			var center := Vector3(-extent * 0.5 + (x + 0.5) * BLOCK_SIZE, 0.0, -extent * 0.5 + (z + 0.5) * BLOCK_SIZE)
			var height := 8.0 + float((x * 7 + z * 11) % 5) * 3.0
			var size := Vector3(12.0 + float((x + z) % 3) * 2.0, height, 12.0 + float((x * 2 + z) % 3) * 2.0)
			_add_building(center, size, Color.from_hsv(float((x * 13 + z * 7) % 100) / 100.0, 0.16, 0.72))

func _add_building(center: Vector3, size: Vector3, color: Color) -> void:
	_add_box("Building", size, center + Vector3(0.0, size.y * 0.5, 0.0), color, true)
	var window_material := _material(Color(0.12, 0.2, 0.25, 0.8))
	for floor_index in range(maxi(1, int(size.y / 3.0))):
		for side in [-1.0, 1.0]:
			var window := MeshInstance3D.new()
			var mesh := BoxMesh.new()
			mesh.size = Vector3(size.x * 0.55, 0.9, 0.08)
			window.mesh = mesh
			window.material_override = window_material
			window.position = center + Vector3(0.0, 1.6 + floor_index * 2.8, side * (size.z * 0.5 + 0.05))
			add_child(window)

func _add_box(label: String, size: Vector3, position: Vector3, color: Color, collision: bool) -> void:
	var body := StaticBody3D.new() if collision else Node3D.new()
	body.name = label
	body.position = position
	var mesh_instance := MeshInstance3D.new()
	var mesh := BoxMesh.new()
	mesh.size = size
	mesh_instance.mesh = mesh
	mesh_instance.material_override = _material(color)
	body.add_child(mesh_instance)
	if collision:
		var shape := CollisionShape3D.new()
		var box := BoxShape3D.new()
		box.size = size
		shape.shape = box
		body.add_child(shape)
	add_child(body)

func _material(color: Color) -> StandardMaterial3D:
	var material := StandardMaterial3D.new()
	material.albedo_color = color
	material.roughness = 0.88
	return material

func _spawn_player() -> void:
	player = CharacterBody3D.new()
	player.name = "Player"
	player.set_script(player_script)
	player.position = Vector3(0.0, 1.2, 0.0)
	add_child(player)

func get_player() -> CharacterBody3D:
	return player
