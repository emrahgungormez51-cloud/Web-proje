extends Node3D
class_name CityWorld

const BLOCKS := 7
const BLOCK_SIZE := 24.0
const ROAD_WIDTH := 10.0
const SIDEWALK_WIDTH := 3.0

const BUILDING_SCENES := [
	"res://assets/kenney/packs/city-kit-commercial/building-a.glb",
	"res://assets/kenney/packs/city-kit-commercial/building-b.glb",
	"res://assets/kenney/packs/city-kit-commercial/building-c.glb",
	"res://assets/kenney/packs/city-kit-commercial/building-d.glb"
]
const TREE_SCENE := "res://assets/kenney/packs/nature-kit/tree-blocks.glb"
const BUSH_SCENE := "res://assets/kenney/packs/nature-kit/plant-bushdetailed.glb"
const TAXI_SCENE := "res://assets/kenney/packs/car-kit/taxi.glb"
const TABLE_SCENE := "res://assets/kenney/packs/furniture-kit/table.glb"
const CHAIR_SCENE := "res://assets/kenney/packs/furniture-kit/chairmoderncushion.glb"
const COFFEE_SCENE := "res://assets/kenney/packs/food-kit/cup-coffee.glb"
const CUPCAKE_SCENE := "res://assets/kenney/packs/food-kit/cupcake.glb"

@onready var player_script := preload("res://scripts/player_controller.gd")

var player: CharacterBody3D
var business_manager: Node
var _rng := RandomNumberGenerator.new()
var _building_packs: Array[PackedScene] = []
var _bush_pack: PackedScene
var _cupcake_pack: PackedScene
var _tree_pack: PackedScene
var _taxi_pack: PackedScene
var _table_pack: PackedScene
var _chair_pack: PackedScene
var _coffee_pack: PackedScene

func _ready() -> void:
	_rng.seed = 20261213
	_load_asset_packs()
	_build_environment()
	_build_city()
	_build_asset_showcase()
	_spawn_player()
	business_manager = Node.new()
	business_manager.name = "BusinessManager"
	business_manager.set_script(preload("res://scripts/business_manager.gd"))
	add_child(business_manager)

func _load_asset_packs() -> void:
	for building_path in BUILDING_SCENES:
		var building_resource := load(building_path) as PackedScene
		if building_resource != null:
			_building_packs.append(building_resource)
	_bush_pack = load(BUSH_SCENE) as PackedScene
	_cupcake_pack = load(CUPCAKE_SCENE) as PackedScene
	_tree_pack = load(TREE_SCENE) as PackedScene
	_taxi_pack = load(TAXI_SCENE) as PackedScene
	_table_pack = load(TABLE_SCENE) as PackedScene
	_chair_pack = load(CHAIR_SCENE) as PackedScene
	_coffee_pack = load(COFFEE_SCENE) as PackedScene
	for entry in [
		[BUSH_SCENE, _bush_pack],
		[CUPCAKE_SCENE, _cupcake_pack],
		[TREE_SCENE, _tree_pack],
		[TAXI_SCENE, _taxi_pack],
		[TABLE_SCENE, _table_pack],
		[CHAIR_SCENE, _chair_pack],
		[COFFEE_SCENE, _coffee_pack]
	]:
		if entry[1] == null:
			push_error("CITY TYCOON asset could not be loaded: " + entry[0])

func _build_environment() -> void:
	var world_environment := WorldEnvironment.new()
	var environment := Environment.new()
	environment.background_mode = Environment.BG_SKY
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.ambient_light_color = Color(0.72, 0.79, 0.88)
	environment.ambient_light_energy = 0.9
	environment.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	environment.tonemap_exposure = 1.05
	world_environment.environment = environment
	add_child(world_environment)

	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-48.0, -32.0, 0.0)
	sun.light_energy = 1.25
	sun.shadow_enabled = true
	sun.directional_shadow_max_distance = 85.0
	add_child(sun)

func _build_city() -> void:
	var extent := BLOCKS * BLOCK_SIZE
	_add_box("Ground", Vector3(extent + 80.0, 0.2, extent + 80.0), Vector3(0.0, -0.12, 0.0), Color(0.20, 0.34, 0.27), true)

	for index in range(BLOCKS + 1):
		var offset := -extent * 0.5 + index * BLOCK_SIZE
		_add_box("Road_NS", Vector3(ROAD_WIDTH, 0.14, extent + ROAD_WIDTH), Vector3(offset, 0.04, 0.0), Color(0.105, 0.12, 0.145), false)
		_add_box("Road_EW", Vector3(extent + ROAD_WIDTH, 0.14, ROAD_WIDTH), Vector3(0.0, 0.04, offset), Color(0.105, 0.12, 0.145), false)
		_add_box("Sidewalk_NS_A", Vector3(SIDEWALK_WIDTH, 0.24, extent + ROAD_WIDTH), Vector3(offset - ROAD_WIDTH * 0.5 - SIDEWALK_WIDTH * 0.5, 0.12, 0.0), Color(0.67, 0.69, 0.70), false)
		_add_box("Sidewalk_NS_B", Vector3(SIDEWALK_WIDTH, 0.24, extent + ROAD_WIDTH), Vector3(offset + ROAD_WIDTH * 0.5 + SIDEWALK_WIDTH * 0.5, 0.12, 0.0), Color(0.67, 0.69, 0.70), false)
		_add_box("Sidewalk_EW_A", Vector3(extent + ROAD_WIDTH, 0.24, SIDEWALK_WIDTH), Vector3(0.0, 0.12, offset - ROAD_WIDTH * 0.5 - SIDEWALK_WIDTH * 0.5), Color(0.67, 0.69, 0.70), false)
		_add_box("Sidewalk_EW_B", Vector3(extent + ROAD_WIDTH, 0.24, SIDEWALK_WIDTH), Vector3(0.0, 0.12, offset + ROAD_WIDTH * 0.5 + SIDEWALK_WIDTH * 0.5), Color(0.67, 0.69, 0.70), false)
		_add_lane_markings(offset, extent)

	for x in range(BLOCKS):
		for z in range(BLOCKS):
			var center := Vector3(-extent * 0.5 + (x + 0.5) * BLOCK_SIZE, 0.0, -extent * 0.5 + (z + 0.5) * BLOCK_SIZE)
			var is_cafe_plot := x == 3 and z == 3
			if is_cafe_plot:
				_add_cafe_building(center)
			else:
				_add_modular_building(center, x, z)
			if _tree_pack != null and (x + z) % 2 == 0:
				_add_model(_tree_pack, center + Vector3(-8.0, 0.0, -8.0), Vector3(0.9, 0.9, 0.9), _rng.randf_range(-PI, PI))
			if _bush_pack != null and (x * 3 + z) % 4 == 0:
				_add_model(_bush_pack, center + Vector3(7.0, 0.0, -7.0), Vector3.ONE * 0.8, _rng.randf_range(-PI, PI))

	_add_parked_taxi(Vector3(7.0, 0.0, 14.0))

func _add_modular_building(center: Vector3, x: int, z: int) -> void:
	if _building_packs.is_empty():
		_add_box("FallbackBuilding", Vector3(12.0, 14.0, 12.0), center + Vector3(0.0, 7.0, 0.0), Color.from_hsv(float((x * 17 + z * 9) % 100) / 100.0, 0.42, 0.86), true)
		return
	var scale_factor := _rng.randf_range(0.78, 1.05)
	var selected_pack: PackedScene = _building_packs[_rng.randi_range(0, _building_packs.size() - 1)]
	var building := selected_pack.instantiate() as Node3D
	building.name = "KenneyCommercialBuilding_%d_%d" % [x, z]
	building.position = center
	building.scale = Vector3.ONE * scale_factor
	building.rotation.y = float(_rng.randi_range(0, 3)) * PI * 0.5
	add_child(building)
	var collider := StaticBody3D.new()
	collider.name = "BuildingCollision"
	collider.position = center + Vector3(0.0, 5.5 * scale_factor, 0.0)
	var shape := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3(11.0 * scale_factor, 11.0 * scale_factor, 11.0 * scale_factor)
	shape.shape = box
	collider.add_child(shape)
	add_child(collider)

func _add_cafe_building(center: Vector3) -> void:
	_add_modular_building(center, 3, 3)
	# The sidewalk patio is a visible business marker until the full interior scene is entered.
	_add_box("CafePatio", Vector3(7.5, 0.18, 5.0), center + Vector3(0.0, 0.16, 8.0), Color(0.90, 0.84, 0.72), false)
	_add_box("CafeSignAccent", Vector3(5.0, 0.55, 0.18), center + Vector3(0.0, 3.0, 6.2), Color(0.08, 0.58, 0.52), false)

func _build_asset_showcase() -> void:
	# A small, real-model outdoor seating setup demonstrates the cafe furniture and product assets.
	if _table_pack == null or _chair_pack == null or _coffee_pack == null or _cupcake_pack == null:
		return
	var base := Vector3(0.0, 0.22, 9.0)
	_add_model(_table_pack, base, Vector3.ONE * 1.0, 0.0)
	_add_model(_chair_pack, base + Vector3(1.35, 0.0, 0.0), Vector3.ONE, -PI * 0.5)
	_add_model(_chair_pack, base + Vector3(-1.35, 0.0, 0.0), Vector3.ONE, PI * 0.5)
	_add_model(_coffee_pack, base + Vector3(0.0, 0.85, 0.0), Vector3.ONE, 0.0)
	_add_model(_cupcake_pack, base + Vector3(0.55, 0.85, 0.25), Vector3.ONE * 0.85, 0.0)

func _add_parked_taxi(position: Vector3) -> void:
	if _taxi_pack == null:
		return
	var taxi := _taxi_pack.instantiate() as Node3D
	taxi.name = "KenneyTaxi_StaticDisplay"
	taxi.position = position
	taxi.rotation.y = PI
	taxi.scale = Vector3.ONE * 1.35
	add_child(taxi)

func _add_model(pack: PackedScene, position: Vector3, model_scale: Vector3, yaw: float) -> Node3D:
	var instance := pack.instantiate() as Node3D
	instance.position = position
	instance.scale = model_scale
	instance.rotation.y = yaw
	add_child(instance)
	return instance

func _add_lane_markings(offset: float, extent: float) -> void:
	var dash_material := _material(Color(0.92, 0.88, 0.68))
	for n in range(12):
		var z := -extent * 0.5 + float(n) * 12.0 + 6.0
		var dash := MeshInstance3D.new()
		var mesh := BoxMesh.new()
		mesh.size = Vector3(0.12, 0.025, 4.0)
		dash.mesh = mesh
		dash.material_override = dash_material
		dash.position = Vector3(offset, 0.13, z)
		add_child(dash)
		var horizontal := MeshInstance3D.new()
		var hmesh := BoxMesh.new()
		hmesh.size = Vector3(4.0, 0.025, 0.12)
		horizontal.mesh = hmesh
		horizontal.material_override = dash_material
		horizontal.position = Vector3(z, 0.13, offset)
		add_child(horizontal)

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
	material.roughness = 0.72
	return material

func _spawn_player() -> void:
	player = CharacterBody3D.new()
	player.name = "Player"
	player.set_script(player_script)
	player.position = Vector3(-6.5, 1.2, 18.0)
	add_child(player)

func get_player() -> CharacterBody3D:
	return player
